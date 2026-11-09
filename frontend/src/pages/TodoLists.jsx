import { useState, useEffect, useRef, useCallback } from "react";

import { CLASSES } from "./classes";
import { stateFromBulletStatus, withTaskState } from "./views/taskTreeUtils";

const API_BASE = "http://localhost:5500";
const SECTION_TYPES = ["school", "forms", "chores", "misc", "projects"];

function uid() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

async function fetchJson(url, opts) {
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error((data && data.error) || `request failed: ${res.status}`);
  return data;
}

function makeSchoolSection() {
  return {
    id: uid(),
    name: "school",
    bullets: CLASSES.flatMap((cls) => [
      { id: uid(), text: cls, done: false, indent: 0 },
      { id: uid(), text: "", done: false, indent: 1 },
    ]),
  };
}

function makeEmptySection(name) {
  return { id: uid(), name, bullets: [{ id: uid(), text: "", done: false, indent: 0 }] };
}

function findChoresSuggestion(typed, history) {
  if (!typed) return null;
  const lower = typed.toLowerCase();
  return history.find(
    (h) => h.toLowerCase().startsWith(lower) && h.toLowerCase() !== lower
  ) ?? null;
}

function isMigrated(bullet) {
  return !!bullet.migrated;
}

// After a bullet's status changes, walk up and update each ancestor's stored status from its children.
function propagateStatuses(bullets, changedIdx) {
  const result = [...bullets];
  let cur = changedIdx;
  while (result[cur].indent > 0) {
    const parentIndent = result[cur].indent - 1;
    let parentIdx = -1;
    for (let i = cur - 1; i >= 0; i--) {
      if (result[i].indent === parentIndent) { parentIdx = i; break; }
      if (result[i].indent < parentIndent) break;
    }
    if (parentIdx === -1) break;
    const childIndent = parentIndent + 1;
    const kids = [];
    for (let i = parentIdx + 1; i < result.length; i++) {
      if (result[i].indent <= parentIndent) break;
      if (result[i].indent === childIndent && result[i].text.trim()) kids.push(result[i]);
    }
    let next;
    if (kids.every((k) => k.status === "done")) next = "done";
    else if (kids.every((k) => k.status !== "done" && k.status !== "in progress")) next = undefined;
    else next = "in progress";
    result[parentIdx] = { ...result[parentIdx], status: next };
    cur = parentIdx;
  }
  return result;
}

function normalizeBullet(b) {
  let out = b;
  if (out.status == null && out.done === true) out = { ...out, status: "done" };
  if (!out.migrated && out.migratedToBulletId) out = { ...out, migrated: true };
  return out;
}

function normalizeLists(rows) {
  return (Array.isArray(rows) ? rows : []).map((list) => ({
    ...list,
    sections: (list.sections || []).map((s) => ({
      ...s,
      bullets: (s.bullets || []).map(normalizeBullet),
    })),
  }));
}

function listStats(sections, allLists) {
  let done = 0, inProgress = 0, migrated = 0, unfinished = 0;
  for (const s of sections || []) {
    for (const b of s.bullets || []) {
      if (!b.text.trim()) continue;
      if (isMigrated(b)) migrated++;
      if (b.status === "done") { done++; continue; }
      if (b.status === "in progress") { inProgress++; continue; }
      unfinished++;
    }
  }
  return { done, inProgress, migrated, unfinished };
}

// ── Bullet input with optional ghost-text autocomplete ──────────────────────
function BulletInput({ value, onChange, onKeyDown, autoFocus, suggestion, className }) {
  const inputRef = useRef(null);
  const remainder = suggestion && suggestion.toLowerCase().startsWith(value.toLowerCase()) && suggestion.length > value.length
    ? suggestion.slice(value.length)
    : null;

  useEffect(() => {
    if (autoFocus && inputRef.current) inputRef.current.focus();
  }, [autoFocus]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <div className="relative flex items-start flex-1 min-w-0">
      <textarea
        ref={inputRef}
        value={value}
        rows={1}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        className={`bg-transparent outline-none flex-1 min-w-0 resize-none overflow-hidden leading-snug ${className}`}
      />
      {remainder && (
        <span className="text-gray-300 dark:text-gray-600 pointer-events-none select-none whitespace-pre">
          {remainder}
        </span>
      )}
    </div>
  );
}

// ── Single section ───────────────────────────────────────────────────────────
function TodoSection({ section, onUpdate, onDelete, choresHistory, allLists, dragHandleProps, isDragging, dropIndicator, dragOverProps }) {
  const [focusId, setFocusId] = useState(null);
  const [draggedBulletId, setDraggedBulletId] = useState(null);
  const [dragOverBulletId, setDragOverBulletId] = useState(null);
  const [bulletDragPos, setBulletDragPos] = useState(null);
  const [ctxMenu, setCtxMenu] = useState(null); // { x, y, bulletIdx }
  const [rawLinkAssignments, setRawLinkAssignments] = useState(null);
  const [ctxMode, setCtxMode] = useState(null); // "add" | "replace"
  const [selectedIds, setSelectedIds] = useState(new Set());
  const undoStack = useRef([]);
  const [anchorIdx, setAnchorIdx] = useState(null);
  const [dotHoverIdx, setDotHoverIdx] = useState(null);
  const [shiftHeld, setShiftHeld] = useState(false);
  const bullets = section.bullets;
  const isSchool = section.name === "school";

  useEffect(() => {
    const down = (e) => { if (e.key === "Shift") setShiftHeld(true); };
    const up = (e) => { if (e.key === "Shift") setShiftHeld(false); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);

  useEffect(() => {
    if (!ctxMenu) return;
    const close = () => { setCtxMenu(null); setRawLinkAssignments(null); setCtxMode(null); };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [ctxMenu]);

  const previewRange = isSchool && shiftHeld && anchorIdx !== null && dotHoverIdx !== null
    ? { from: Math.min(anchorIdx, dotHoverIdx), to: Math.max(anchorIdx, dotHoverIdx) }
    : null;

  function handleDotClick(e, idx) {
    if (!isSchool || bullets[idx].indent === 0) return;
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(bullets[idx].id)) next.delete(bullets[idx].id);
        else next.add(bullets[idx].id);
        return next;
      });
    } else if (e.shiftKey && anchorIdx !== null) {
      const from = Math.min(anchorIdx, idx);
      const to = Math.max(anchorIdx, idx);
      const next = new Set();
      for (let i = from; i <= to; i++) {
        if (bullets[i].indent > 0) next.add(bullets[i].id);
      }
      setSelectedIds(next);
    } else {
      setSelectedIds(new Set([bullets[idx].id]));
      setAnchorIdx(idx);
    }
  }

  function getClassForBullet(idx) {
    for (let i = idx - 1; i >= 0; i--) {
      if (bullets[i].indent === 0) return bullets[i].text;
    }
    return null;
  }

  async function fetchLinkAssignments(bulletIdx) {
    const cls = getClassForBullet(bulletIdx);
    if (!cls) { setRawLinkAssignments([]); return; }
    setRawLinkAssignments("loading");
    try {
      const data = await fetchJson(`${API_BASE}/api/assignments`);
      setRawLinkAssignments(data.filter((a) => a.course === cls && a.status !== "done"));
    } catch {
      setRawLinkAssignments([]);
    }
  }

  function buildLinkEntry(bulletIdx, subtasks, assignment) {
    const bullet = bullets[bulletIdx];
    if (bullet.indent === 1) {
      const taskId = `task_${Date.now()}_${bulletIdx}`;
      subtasks.push(withTaskState({ id: taskId, text: bullet.text, children: [] }, stateFromBulletStatus(bullet.status)));
      return { assignmentId: assignment.id, assignmentTitle: assignment.title, subtaskId: taskId };
    } else if (bullet.indent === 2) {
      let parentText = null;
      for (let i = bulletIdx - 1; i >= 0; i--) {
        if (bullets[i].indent === 1) { parentText = bullets[i].text; break; }
        if (bullets[i].indent < 1) break;
      }
      const childId = `task_${Date.now()}_${bulletIdx}`;
      const child = withTaskState({ id: childId, text: bullet.text }, stateFromBulletStatus(bullet.status));
      if (parentText) {
        const existing = subtasks.find((t) => t.text === parentText);
        if (existing) {
          existing.children = [...existing.children, child];
          return { assignmentId: assignment.id, assignmentTitle: assignment.title, subtaskId: existing.id, childId };
        }
        const parentId = `task_${Date.now() + 1}_${bulletIdx}`;
        subtasks.push({ id: parentId, text: parentText, done: false, children: [child] });
        return { assignmentId: assignment.id, assignmentTitle: assignment.title, subtaskId: parentId, childId };
      }
      const taskId = `task_${Date.now()}_${bulletIdx}`;
      subtasks.push(withTaskState({ id: taskId, text: bullet.text, children: [] }, stateFromBulletStatus(bullet.status)));
      return { assignmentId: assignment.id, assignmentTitle: assignment.title, subtaskId: taskId };
    }
    return null;
  }

  async function linkToAssignment(assignment, mode) {
    const targetIdxs = selectedIds.size > 0
      ? bullets.map((b, i) => i).filter((i) => selectedIds.has(bullets[i].id) && bullets[i].indent > 0)
      : [ctxMenu.bulletIdx];

    const subtasks = mode === "replace"
      ? []
      : (assignment.subtasks || []).map((t) => ({ ...t, children: [...(t.children || [])] }));
    const updates = [];

    for (const bulletIdx of targetIdxs) {
      if (mode === "add") {
        const alreadyLinked = (bullets[bulletIdx].linkedTasks || []).some((l) => l.assignmentId === assignment.id);
        if (alreadyLinked) continue;
      }
      const entry = buildLinkEntry(bulletIdx, subtasks, assignment);
      if (entry) updates.push({ bulletIdx, entry });
    }

    fetchJson(`${API_BASE}/api/assignments/${assignment.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subtasks }),
    }).catch(console.error);

    setBullets((prev) => prev.map((b, i) => {
      const upd = updates.find((u) => u.bulletIdx === i);
      if (!upd) return b;
      if (mode === "replace") {
        const prevLinked = (b.linkedTasks || []).filter((l) => l.assignmentId !== assignment.id);
        return { ...b, linkedTasks: [...prevLinked, upd.entry] };
      }
      return { ...b, linkedTasks: [...(b.linkedTasks || []), upd.entry] };
    }));

    setSelectedIds(new Set());
    setCtxMenu(null);
    setRawLinkAssignments(null);
    setCtxMode(null);
  }

  function linkToExistingSubtask(assignment, subtaskId, childId) {
    const bulletIdx = ctxMenu.bulletIdx;
    const bullet = bullets[bulletIdx];
    const entry = { assignmentId: assignment.id, assignmentTitle: assignment.title, subtaskId, childId: childId || undefined };
    updateBullet(bullet.id, { linkedTasks: [...(bullet.linkedTasks || []), entry] });
    setSelectedIds(new Set());
    setCtxMenu(null);
    setRawLinkAssignments(null);
    setCtxMode(null);
  }

  async function apiRemoveLink(link, allAssignments) {
    const data = allAssignments.find((a) => a.id === link.assignmentId);
    if (!data) return;
    let subtasks = data.subtasks || [];
    if (link.childId) {
      subtasks = subtasks.map((t) => t.id !== link.subtaskId ? t : {
        ...t, children: (t.children || []).filter((c) => c.id !== link.childId),
      });
    } else {
      subtasks = subtasks.filter((t) => t.id !== link.subtaskId);
    }
    fetchJson(`${API_BASE}/api/assignments/${link.assignmentId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subtasks }),
    }).catch(console.error);
  }

  async function removeFromAssignment(bulletIdx, link) {
    const bullet = bullets[bulletIdx];
    updateBullet(bullet.id, { linkedTasks: (bullet.linkedTasks || []).filter((l) => l.assignmentId !== link.assignmentId) });
    setCtxMenu(null);
    setRawLinkAssignments(null);
    setCtxMode(null);
    const all = await fetchJson(`${API_BASE}/api/assignments`).catch(() => []);
    apiRemoveLink(link, all);
  }

  async function removeFromAllAssignments(bulletIdx) {
    const bullet = bullets[bulletIdx];
    const links = [...(bullet.linkedTasks || [])];
    updateBullet(bullet.id, { linkedTasks: [] });
    setCtxMenu(null);
    setRawLinkAssignments(null);
    setCtxMode(null);
    const all = await fetchJson(`${API_BASE}/api/assignments`).catch(() => []);
    for (const link of links) apiRemoveLink(link, all);
  }

  async function syncBulletStatusToAssignments(bullet, status) {
    const state = stateFromBulletStatus(status);
    const all = await fetchJson(`${API_BASE}/api/assignments`).catch(() => []);
    for (const link of bullet.linkedTasks || []) {
      const data = all.find((a) => a.id === link.assignmentId);
      if (!data) continue;
      const subtasks = (data.subtasks || []).map((t) => {
        if (t.id !== link.subtaskId) return t;
        if (link.childId) {
          return { ...t, children: (t.children || []).map((c) => c.id === link.childId ? withTaskState(c, state) : c) };
        }
        return withTaskState(t, state);
      });
      fetchJson(`${API_BASE}/api/assignments/${link.assignmentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subtasks }),
      }).catch(console.error);
    }
  }

  const setBullets = useCallback(
    (next) => onUpdate({ ...section, bullets: typeof next === "function" ? next(bullets) : next }),
    [section, onUpdate, bullets]
  );

  const updateBullet = (id, patch) =>
    setBullets((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  const handleBulletDragOver = (e, targetId) => {
    e.preventDefault();
    if (!draggedBulletId || draggedBulletId === targetId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setDragOverBulletId(targetId);
    setBulletDragPos(e.clientY < rect.top + rect.height / 2 ? "before" : "after");
  };

  const handleBulletDrop = (e, targetId) => {
    e.preventDefault();
    if (!draggedBulletId || draggedBulletId === targetId) return;
    const fromIdx = bullets.findIndex((b) => b.id === draggedBulletId);
    const next = bullets.filter((b) => b.id !== draggedBulletId);
    const toIdx = bulletDragPos === "after"
      ? next.findIndex((b) => b.id === targetId) + 1
      : next.findIndex((b) => b.id === targetId);
    next.splice(toIdx, 0, bullets[fromIdx]);
    setBullets(next);
    setDraggedBulletId(null);
    setDragOverBulletId(null);
    setBulletDragPos(null);
  };

  const handleKeyDown = (e, bullet, idx) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const newBullet = { id: uid(), text: "", done: false, indent: bullet.indent };
      const next = [...bullets];
      next.splice(idx + 1, 0, newBullet);
      setBullets(next);
      setFocusId(newBullet.id);
    } else if (e.key === "Tab") {
      e.preventDefault();
      if (section.name === "chores") {
        const suggestion = findChoresSuggestion(bullet.text, choresHistory);
        if (suggestion && suggestion.toLowerCase().startsWith(bullet.text.toLowerCase()) && suggestion.length > bullet.text.length) {
          updateBullet(bullet.id, { text: suggestion });
          return;
        }
      }
      if (!e.shiftKey && bullet.indent < 2 && idx > 0) {
        updateBullet(bullet.id, { indent: bullet.indent + 1 });
      } else if (e.shiftKey && bullet.indent > 0) {
        updateBullet(bullet.id, { indent: bullet.indent - 1 });
      }
    } else if (e.key === "ArrowUp") {
      if (idx > 0) { e.preventDefault(); setFocusId(bullets[idx - 1].id); }
    } else if (e.key === "ArrowDown") {
      if (idx < bullets.length - 1) { e.preventDefault(); setFocusId(bullets[idx + 1].id); }
    } else if (e.key === "Backspace" && bullet.text === "") {
      e.preventDefault();
      if (bullets.length === 1) { onDelete(); return; }
      undoStack.current.push(bullets);
      if (undoStack.current.length > 20) undoStack.current.shift();
      const next = bullets.filter((b) => b.id !== bullet.id);
      setBullets(next);
      const prevIdx = Math.max(0, idx - 1);
      setFocusId(next[prevIdx]?.id ?? null);
    } else if ((e.ctrlKey || e.metaKey) && e.key === "z") {
      if (undoStack.current.length > 0) {
        e.preventDefault();
        setBullets(undoStack.current.pop());
      }
    } else if (e.key === "Escape") {
      setSelectedIds(new Set());
    }
  };

  return (
    <div className={`mb-3 relative ${isDragging ? "opacity-40" : ""}`} {...dragOverProps}>
      {dropIndicator === "before" && <div className="absolute -top-1 left-0 right-0 h-0.5 bg-gray-400 dark:bg-gray-500 rounded-full" />}
      {dropIndicator === "after" && <div className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gray-400 dark:bg-gray-500 rounded-full" />}
      <div className="flex items-center justify-between mb-1 group">
        <div className="flex items-center gap-1">
          <span
            {...dragHandleProps}
            className="text-gray-200 dark:text-gray-700 cursor-grab active:cursor-grabbing select-none text-xs"
            title="drag to reorder"
          >
            ⠿
          </span>
          <span className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500">
            {section.name}
          </span>
          {isSchool && selectedIds.size > 0 && (
            <span className="text-xs text-teal-500 dark:text-teal-400 ml-1">{selectedIds.size} selected</span>
          )}
        </div>
      </div>

      <div className="space-y-0.5">
        {bullets.map((bullet, idx) => {
          const suggestion = section.name === "chores" ? findChoresSuggestion(bullet.text, choresHistory) : null;
          const migrated = isMigrated(bullet);
          const isSelected = selectedIds.has(bullet.id);
          const inPreview = previewRange && idx >= previewRange.from && idx <= previewRange.to && bullet.indent > 0;
          const linkedNames = bullet.linkedTasks?.length > 0
            ? bullet.linkedTasks.map((l) => l.assignmentTitle || `#${l.assignmentId}`).join(", ")
            : null;

          return (
            <div
              key={bullet.id}
              className={`group relative flex items-start gap-1.5 w-full rounded ${
                isSelected ? "bg-teal-50 dark:bg-teal-900/20" : inPreview ? "bg-blue-50 dark:bg-blue-900/10" : ""
              } ${draggedBulletId === bullet.id ? "opacity-40" : ""}`}
              onDragOver={(e) => handleBulletDragOver(e, bullet.id)}
              onDrop={(e) => handleBulletDrop(e, bullet.id)}
              onDragEnd={() => { setDraggedBulletId(null); setDragOverBulletId(null); setBulletDragPos(null); }}
              onContextMenu={isSchool && bullet.indent > 0 ? (e) => {
                e.preventDefault();
                setCtxMenu({ x: e.clientX, y: e.clientY, bulletIdx: idx });
                fetchLinkAssignments(idx);
              } : undefined}
            >
              {dragOverBulletId === bullet.id && bulletDragPos === "before" && <div className="absolute -top-px left-0 right-0 h-0.5 bg-gray-400 dark:bg-gray-500 rounded-full" />}
              {dragOverBulletId === bullet.id && bulletDragPos === "after" && <div className="absolute -bottom-px left-0 right-0 h-0.5 bg-gray-400 dark:bg-gray-500 rounded-full" />}
              <div className={`flex items-start gap-1.5 flex-1 min-w-0 ${bullet.indent === 1 ? "ml-5" : bullet.indent === 2 ? "ml-10" : ""}`}>
                <button
                  type="button"
                  onClick={() => {
                    const next = bullet.status === "done" ? undefined : bullet.status === "in progress" ? "done" : "in progress";
                    const updated = bullets.map((b) => b.id === bullet.id ? { ...b, status: next } : b);
                    setBullets(propagateStatuses(updated, idx));
                    if (bullet.linkedTasks?.length > 0) syncBulletStatusToAssignments(bullet, next);
                  }}
                  className={`w-3 h-3 flex-shrink-0 rounded-full border transition-colors cursor-pointer mt-1 ${
                    bullet.status === "done"
                      ? "bg-green-400 border-green-400 dark:bg-green-500 dark:border-green-500"
                      : bullet.status === "in progress"
                      ? "bg-amber-400 border-amber-400 dark:bg-amber-500 dark:border-amber-500"
                      : "border-gray-300 dark:border-gray-600"
                  }`}
                />
                <span
                  draggable={!isSchool || bullet.indent === 0}
                  onDragStart={(e) => { if (!isSchool || bullet.indent === 0) { e.dataTransfer.effectAllowed = "move"; setDraggedBulletId(bullet.id); } }}
                  onClick={(e) => handleDotClick(e, idx)}
                  onMouseEnter={() => isSchool && bullet.indent > 0 && setDotHoverIdx(idx)}
                  onMouseLeave={() => setDotHoverIdx(null)}
                  className={`select-none mt-0.5 ${
                    isSchool && bullet.indent > 0
                      ? `cursor-pointer ${isSelected ? "text-teal-500 dark:text-teal-400" : inPreview ? "text-blue-400 dark:text-blue-500" : "text-gray-300 dark:text-gray-600 hover:text-gray-500 dark:hover:text-gray-400"}`
                      : "text-gray-300 dark:text-gray-600 cursor-grab active:cursor-grabbing"
                  }`}
                >
                  {bullet.indent === 2 ? "▪" : bullet.indent === 1 ? "◦" : "•"}
                </span>
                <BulletInput
                  value={bullet.text}
                  onChange={(text) => updateBullet(bullet.id, { text })}
                  onKeyDown={(e) => handleKeyDown(e, bullet, idx)}
                  autoFocus={focusId === bullet.id}
                  suggestion={suggestion}
                  className={`text-sm ${
                    bullet.status === "done"
                      ? "line-through text-gray-400 dark:text-gray-600"
                      : migrated
                      ? "text-blue-500 dark:text-blue-400"
                      : bullet.text.includes("@claude")
                      ? "text-violet-600 dark:text-violet-400"
                      : "text-gray-700 dark:text-gray-200"
                  }`}
                />
              </div>
              {linkedNames && (
                <span className="group/linked relative flex-shrink-0 text-[10px] text-teal-500 dark:text-teal-400 select-none leading-none cursor-default">
                  ◈
                  <div className="absolute right-0 bottom-full mb-1 z-50 pointer-events-none opacity-0 group-hover/linked:opacity-100 transition-opacity">
                    <div className="bg-gray-800 dark:bg-gray-700 text-white text-xs rounded px-2 py-1 whitespace-nowrap shadow">
                      {linkedNames}
                    </div>
                  </div>
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  if (bullets.length === 1) { onDelete(); return; }
                  undoStack.current.push(bullets);
                  if (undoStack.current.length > 20) undoStack.current.shift();
                  setBullets(bullets.filter((b) => b.id !== bullet.id));
                }}
                className="opacity-0 group-hover:opacity-100 flex-shrink-0 text-gray-300 dark:text-gray-600 hover:text-red-400 dark:hover:text-red-500 text-xs leading-none transition-opacity"
              >
                ×
              </button>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => {
          const newBullet = { id: uid(), text: "", done: false, indent: 0 };
          setBullets((prev) => [...prev, newBullet]);
          setFocusId(newBullet.id);
        }}
        className="mt-1 text-xs text-gray-400 dark:text-gray-600 hover:text-gray-600 dark:hover:text-gray-400 ml-5"
      >
        + bullet
      </button>

      {ctxMenu && isSchool && (() => {
        const n = selectedIds.size;
        const alreadyLinkedIds = new Set((bullets[ctxMenu.bulletIdx]?.linkedTasks || []).map((l) => l.assignmentId));
        const addList = rawLinkAssignments === "loading" || rawLinkAssignments === null ? rawLinkAssignments
          : rawLinkAssignments.filter((a) => !alreadyLinkedIds.has(a.id));
        const replaceList = rawLinkAssignments;

        function renderSubmenu(list, mode) {
          return (
            <div className="absolute left-full top-0 ml-0.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded shadow-lg py-1 min-w-[180px]">
              {list === "loading" ? (
                <div className="px-3 py-1.5 text-sm text-gray-400">loading...</div>
              ) : !list || list.length === 0 ? (
                <div className="px-3 py-1.5 text-sm text-gray-400">no unfinished assignments</div>
              ) : (
                list.map((a) => (
                  <button key={a.id} type="button" onClick={() => linkToAssignment(a, mode)}
                    className="w-full text-left px-3 py-1.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700">
                    {a.title}
                  </button>
                ))
              )}
            </div>
          );
        }

        const bulletLinkedTasks = bullets[ctxMenu.bulletIdx]?.linkedTasks || [];

        return (
          <div
            style={{ position: "fixed", left: ctxMenu.x, top: ctxMenu.y, zIndex: 1000 }}
            className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded shadow-lg py-1 min-w-[150px]"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="relative px-3 py-1.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-default flex items-center justify-between"
              onMouseEnter={() => setCtxMode("add")}>
              <span>{n > 1 ? `Add ${n} to` : "Add to"}</span>
              <span className="text-gray-400 ml-4 text-xs">▶</span>
              {ctxMode === "add" && renderSubmenu(addList, "add")}
            </div>
            <div className="relative px-3 py-1.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-default flex items-center justify-between"
              onMouseEnter={() => setCtxMode("replace")}>
              <span>{n > 1 ? `Replace ${n} tasks in` : "Replace with"}</span>
              <span className="text-gray-400 ml-4 text-xs">▶</span>
              {ctxMode === "replace" && renderSubmenu(replaceList, "replace")}
            </div>
            {bulletLinkedTasks.length > 0 && (
              <div className="relative px-3 py-1.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-default flex items-center justify-between"
                onMouseEnter={() => setCtxMode("remove")}>
                <span>Remove from</span>
                <span className="text-gray-400 ml-4 text-xs">▶</span>
                {ctxMode === "remove" && (
                  <div className="absolute left-full top-0 ml-0.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded shadow-lg py-1 min-w-[180px]">
                    {bulletLinkedTasks.length > 1 && (
                      <button type="button"
                        onClick={() => removeFromAllAssignments(ctxMenu.bulletIdx)}
                        className="w-full text-left px-3 py-1.5 text-sm text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700 border-b border-gray-100 dark:border-gray-700">
                        All
                      </button>
                    )}
                    {bulletLinkedTasks.map((link) => (
                      <button key={link.assignmentId} type="button"
                        onClick={() => removeFromAssignment(ctxMenu.bulletIdx, link)}
                        className="w-full text-left px-3 py-1.5 text-sm text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700">
                        {link.assignmentTitle || `#${link.assignmentId}`}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}

// ── Single todo card ─────────────────────────────────────────────────────────
function TodoCard({ list, onUpdate, onDelete, onMigrateCreate, choresHistory, allLists, defaultCollapsed }) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed ?? false);
  const [editingDate, setEditingDate] = useState(false);
  const [editingEndDate, setEditingEndDate] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(list.title || "");
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [dragPos, setDragPos] = useState(null);
  const sections = list.sections || [];
  const existingNames = new Set(sections.map((s) => s.name));

  const updateSections = (next) => onUpdate({ ...list, sections: next });
  const updateSection = (updated) =>
    updateSections(sections.map((s) => (s.id === updated.id ? updated : s)));
  const deleteSection = (id) => updateSections(sections.filter((s) => s.id !== id));

  const addSection = (name) => {
    if (existingNames.has(name)) return;
    const section = name === "school" ? makeSchoolSection() : makeEmptySection(name);
    updateSections([...sections, section]);
  };

  const commitTitle = () => {
    setEditingTitle(false);
    onUpdate({ ...list, title: titleDraft.trim() });
  };

  const handleDelete = () => {
    if (!window.confirm("Delete this list? This cannot be undone.")) return;
    onDelete();
  };

  const handleMigrate = async () => {
    const idMap = {};
    const newSections = sections
      .map((s) => ({
        ...s,
        id: uid(),
        bullets: s.bullets
          .filter((b) => b.text.trim() !== "" && b.status !== "done" && !isMigrated(b))
          .map((b) => {
            const newId = uid();
            idMap[b.id] = newId;
            return { ...b, id: newId, migratedToBulletId: undefined, migrated: undefined };
          }),
      }))
      .filter((s) => s.bullets.length > 0);

    if (newSections.length === 0) return;

    await onMigrateCreate(list.id, newSections);

    const updatedSections = sections.map((s) => ({
      ...s,
      bullets: s.bullets.map((b) =>
        idMap[b.id] ? { ...b, migratedToBulletId: idMap[b.id], migrated: true } : b
      ),
    }));
    onUpdate({ ...list, sections: updatedSections });
  };

  const handleDragOver = (e, targetId) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setDragOverId(targetId);
    setDragPos(e.clientY < rect.top + rect.height / 2 ? "before" : "after");
  };

  const handleDrop = (e, targetId) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) return;
    const fromIdx = sections.findIndex((s) => s.id === draggedId);
    const toIdx = sections.findIndex((s) => s.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...sections];
    const [moved] = next.splice(fromIdx, 1);
    const insertAt = dragPos === "after"
      ? next.findIndex((s) => s.id === targetId) + 1
      : next.findIndex((s) => s.id === targetId);
    next.splice(insertAt, 0, moved);
    updateSections(next);
    setDraggedId(null);
    setDragOverId(null);
    setDragPos(null);
  };

  const hasMigratable =
    list.date < todayIso() &&
    sections.some((s) =>
      s.bullets.some((b) => b.text.trim() !== "" && b.status !== "done" && !isMigrated(b))
    );

  const stats = listStats(list.sections, allLists);

  // ── Collapsed view ──────────────────────────────────────────────────────────
  if (collapsed) {
    return (
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 shadow-sm flex items-start gap-2">
        <div className="flex flex-col flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
              {list.date}{list.end_date ? ` - ${list.end_date}` : ""}
            </span>
            {list.title && (
              <span className="text-xs text-gray-400 dark:text-gray-500">{list.title}</span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className="text-xs text-green-600 dark:text-green-400">{stats.done} done</span>
            <span className="text-xs text-amber-600 dark:text-amber-400">{stats.inProgress} in progress</span>
            <span className="text-xs text-gray-400 dark:text-gray-500">{stats.unfinished} unfinished</span>
            <span className="text-xs text-blue-600 dark:text-blue-400">{stats.migrated} migrated</span>
          </div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0 mt-0.5">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 leading-none px-0.5 text-base"
            title="expand"
          >
            ▾
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="text-gray-300 dark:text-gray-600 hover:text-red-400 dark:hover:text-red-500 text-lg leading-none px-0.5"
          >
            ×
          </button>
        </div>
      </div>
    );
  }

  // ── Expanded view ───────────────────────────────────────────────────────────
  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-4 shadow-sm">
      {/* Card header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex flex-col gap-0.5">
          {/* Date */}
          {editingDate ? (
            <input
              type="date"
              autoFocus
              defaultValue={list.date}
              className="text-sm border border-gray-200 dark:border-gray-700 rounded px-1 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
              onBlur={(e) => { setEditingDate(false); onUpdate({ ...list, date: e.target.value }); }}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === "Escape") e.target.blur(); }}
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingDate(true)}
              className="text-sm font-semibold text-gray-700 dark:text-gray-200 hover:underline text-left"
            >
              {list.date}
              {list.end_date ? ` - ${list.end_date}` : ""}
            </button>
          )}

          {/* End date toggle */}
          {!list.end_date && !editingEndDate && (
            <button
              type="button"
              onClick={() => setEditingEndDate(true)}
              className="text-xs text-gray-300 dark:text-gray-600 hover:text-gray-500 dark:hover:text-gray-400 text-left"
            >
              + end date
            </button>
          )}
          {editingEndDate && (
            <input
              type="date"
              autoFocus
              defaultValue={list.end_date || ""}
              className="text-xs border border-gray-200 dark:border-gray-700 rounded px-1 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
              onBlur={(e) => { setEditingEndDate(false); onUpdate({ ...list, end_date: e.target.value || null }); }}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === "Escape") e.target.blur(); }}
            />
          )}
          {list.end_date && !editingDate && (
            <button
              type="button"
              onClick={() => setEditingEndDate(true)}
              className="text-xs text-gray-400 dark:text-gray-500 hover:underline text-left"
            >
              ends {list.end_date}
            </button>
          )}
          {editingEndDate && list.end_date && (
            <button
              type="button"
              onClick={() => { setEditingEndDate(false); onUpdate({ ...list, end_date: null }); }}
              className="text-xs text-red-400 hover:underline text-left"
            >
              remove end date
            </button>
          )}

          {/* Title */}
          {editingTitle ? (
            <input
              autoFocus
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === "Escape") commitTitle(); }}
              className="text-xs border border-gray-200 dark:border-gray-700 rounded px-1 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300"
              placeholder="title..."
            />
          ) : list.title ? (
            <button
              type="button"
              onClick={() => { setTitleDraft(list.title); setEditingTitle(true); }}
              className="text-xs text-left text-gray-500 dark:text-gray-400 hover:underline"
            >
              {list.title}
            </button>
          ) : null}
        </div>

        {/* Header controls */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {hasMigratable && (
            <button
              type="button"
              onClick={handleMigrate}
              className="text-xs text-blue-500 dark:text-blue-400 hover:underline"
            >
              migrate to today →
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="text-gray-300 dark:text-gray-600 hover:text-gray-500 dark:hover:text-gray-400 leading-none px-0.5 text-base"
            title="collapse"
          >
            ▴
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="text-gray-300 dark:text-gray-600 hover:text-red-400 dark:hover:text-red-500 text-lg leading-none px-0.5"
          >
            ×
          </button>
        </div>
      </div>

      {/* Add section buttons */}
      <div className="flex gap-1 mb-3">
        {SECTION_TYPES.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => addSection(name)}
            disabled={existingNames.has(name)}
            className={`text-xs px-2 py-0.5 rounded border transition-colors ${
              existingNames.has(name)
                ? "border-gray-100 dark:border-gray-800 text-gray-300 dark:text-gray-700 cursor-default"
                : "border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
            }`}
          >
            + {name}
          </button>
        ))}
      </div>

      {/* Sections */}
      <div
        onDragEnd={() => { setDraggedId(null); setDragOverId(null); setDragPos(null); }}
      >
        {sections.map((section) => (
          <TodoSection
            key={section.id}
            section={section}
            onUpdate={updateSection}
            onDelete={() => deleteSection(section.id)}
            choresHistory={choresHistory}
            allLists={allLists}
            isDragging={draggedId === section.id}
            dropIndicator={dragOverId === section.id ? dragPos : null}
            dragHandleProps={{
              draggable: true,
              onDragStart: (e) => { e.dataTransfer.effectAllowed = "move"; setDraggedId(section.id); },
            }}
            dragOverProps={{
              onDragOver: (e) => handleDragOver(e, section.id),
              onDrop: (e) => handleDrop(e, section.id),
            }}
          />
        ))}
      </div>

    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────
export default function TodoLists() {
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const debounceRef = useRef({});

  useEffect(() => {
    (async () => {
      const rows = await fetchJson(`${API_BASE}/api/todos/`);
      setLists(normalizeLists(rows));
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        if (Object.keys(debounceRef.current).length > 0) return;
        fetchJson(`${API_BASE}/api/todos/`).then((rows) => setLists(normalizeLists(rows))).catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const choresHistory = (() => {
    const texts = new Set();
    for (const list of lists) {
      for (const section of list.sections || []) {
        if (section.name === "chores") {
          for (const b of section.bullets || []) {
            if (b.text) texts.add(b.text);
          }
        }
      }
    }
    return [...texts];
  })();

  const addList = async () => {
    const created = await fetchJson(`${API_BASE}/api/todos/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: todayIso(), sections: [] }),
    });
    setLists((prev) => [created, ...prev]);
  };

  const deleteList = async (id) => {
    setLists((prev) => prev.filter((l) => l.id !== id));
    await fetchJson(`${API_BASE}/api/todos/${id}`, { method: "DELETE" });
  };

  const updateList = useCallback((updated) => {
    setLists((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
    if (debounceRef.current[updated.id]) clearTimeout(debounceRef.current[updated.id]);
    debounceRef.current[updated.id] = setTimeout(async () => {
      delete debounceRef.current[updated.id];
      await fetchJson(`${API_BASE}/api/todos/${updated.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: updated.date,
          end_date: updated.end_date || null,
          title: updated.title || "",
          sections: updated.sections,
        }),
      }).catch(console.error);
    }, 600);
  }, []);

  const migrateCreate = useCallback(async (fromListId, newSections) => {
    const today = todayIso();
    const existing = lists.find((l) => l.date === today && l.id !== fromListId);
    if (existing) {
      const mergedSections = existing.sections.map((s) => ({ ...s, bullets: [...s.bullets] }));
      for (const ns of newSections) {
        const match = mergedSections.find((s) => s.name === ns.name);
        if (match) {
          match.bullets.push(...ns.bullets);
        } else {
          mergedSections.push(ns);
        }
      }
      const updated = { ...existing, sections: mergedSections };
      setLists((prev) => prev.map((l) => (l.id === existing.id ? updated : l)));
      await fetchJson(`${API_BASE}/api/todos/${existing.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: updated.date, end_date: updated.end_date || null, title: updated.title || "", sections: updated.sections }),
      }).catch(console.error);
    } else {
      const created = await fetchJson(`${API_BASE}/api/todos/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: today, sections: newSections }),
      });
      setLists((prev) => [created, ...prev]);
    }
  }, [lists]);

  if (loading) {
    return <div className="text-sm text-gray-400 dark:text-gray-500 p-6">loading...</div>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Daily Lists</h2>
        <button
          type="button"
          onClick={addList}
          className="px-3 py-1.5 rounded border border-gray-200 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          + new list
        </button>
      </div>

      {lists.length === 0 && (
        <p className="text-sm text-gray-400 dark:text-gray-500">no lists yet — create one above</p>
      )}

      <div className="grid grid-cols-3 gap-4 items-start">
        <div>
          {lists[0] && (
            <TodoCard
              key={lists[0].id}
              list={lists[0]}
              onUpdate={updateList}
              onDelete={() => deleteList(lists[0].id)}
              onMigrateCreate={migrateCreate}
              choresHistory={choresHistory}
              allLists={lists}
              defaultCollapsed={false}
            />
          )}
        </div>
        <div className="space-y-2">
          {lists.slice(1).map((list) => (
            <TodoCard
              key={list.id}
              list={list}
              onUpdate={updateList}
              onDelete={() => deleteList(list.id)}
              onMigrateCreate={migrateCreate}
              choresHistory={choresHistory}
              allLists={lists}
              defaultCollapsed={true}
            />
          ))}
        </div>
        <div />
      </div>
    </div>
  );
}
