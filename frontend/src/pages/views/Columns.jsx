import { useEffect, useMemo, useRef, useState } from "react";
import { createTaskId, cycleTaskState } from "./taskTreeUtils";
import SubtaskCheckbox from "./SubtaskCheckbox";
import { activeClasses, classHeaderBorder, classTerm, classTone } from "../classes";

const STATUSES = ["not started", "just started", "almost done", "done"];
const LENGTHS = ["short", "medium", "long"];

function StarIcon({ className = "" }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden="true">
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.539 1.118l-2.8-2.034a1 1 0 00-1.176 0l-2.8 2.034c-.783.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81H7.03a1 1 0 00.95-.69l1.07-3.292z" />
    </svg>
  );
}

function statusTone(status) {
  if (status === "done") return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200";
  if (status === "almost done") return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200";
  if (status === "just started") return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200";
  return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
}

function lengthTone(length) {
  if (length === "long") return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-200";
  if (length === "medium") return "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-200";
  return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
}

function Pill({ children, className = "" }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${className}`}>
      {children}
    </span>
  );
}

function parseDue(due_date) {
  if (!due_date) return null;
  const t = new Date(`${due_date}T23:59:59`).getTime();
  return Number.isFinite(t) ? t : null;
}

const DRAG_CLS = "text-gray-300 dark:text-gray-600 text-xs flex-shrink-0 cursor-grab active:cursor-grabbing select-none";
const ROW_CLS = "flex items-center gap-1.5 group min-w-0";
const DEL_BTN = "text-gray-400 dark:text-gray-600 hover:text-red-400 dark:hover:text-red-400 text-xs flex-shrink-0 opacity-0 group-hover:opacity-100 leading-none";
const CHILD_INPUT = "w-full max-w-[10rem] text-xs border border-gray-200 dark:border-gray-700 rounded px-1.5 py-0.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100";

function createEmptyTask(text = "") {
  return {
    id: createTaskId("task"),
    text,
    done: false,
    children: [],
  };
}

function createEmptyChild(text = "") {
  return {
    id: createTaskId("child"),
    text,
    done: false,
  };
}

function moveTopLevelTask(list, movedId, targetId, mode) {
  if (!Array.isArray(list) || !movedId || !targetId || movedId === targetId) return list;

  const sourceIndex = list.findIndex((item) => item.id === movedId);
  const targetIndex = list.findIndex((item) => item.id === targetId);
  if (sourceIndex === -1 || targetIndex === -1) return list;

  const next = [...list];
  const [moved] = next.splice(sourceIndex, 1);
  if (!moved) return list;

  const adjustedTargetIndex = next.findIndex((item) => item.id === targetId);
  if (adjustedTargetIndex === -1) return list;

  if (mode === "into") {
    const target = next[adjustedTargetIndex];
    next[adjustedTargetIndex] = {
      ...target,
      children: [...(target.children || []), moved],
    };
    return next;
  }

  const insertIndex = mode === "after" ? adjustedTargetIndex + 1 : adjustedTargetIndex;
  next.splice(insertIndex, 0, moved);
  return next;
}

function useDrag(list, onReorder) {
  const [dragIdx, setDragIdx] = useState(null);
  const overIdx = useRef(null);
  return {
    dragIdx,
    getProps: (i) => ({
      draggable: true,
      onDragStart: () => setDragIdx(i),
      onDragOver: (e) => { e.preventDefault(); overIdx.current = i; },
      onDrop: () => {
        if (dragIdx !== null && overIdx.current !== null && dragIdx !== overIdx.current) {
          const r = [...list]; const [m] = r.splice(dragIdx, 1); r.splice(overIdx.current, 0, m);
          onReorder(r);
        }
        setDragIdx(null); overIdx.current = null;
      },
      onDragEnd: () => { setDragIdx(null); overIdx.current = null; },
    }),
  };
}

function SubtaskItem({ subtask, onToggle, onDelete, onToggleChild, onDeleteChild, onAddChild, onReorderChildren, onRename, onRenameChild, editing, dragHandleProps, isDragging, containerDragProps, dropMode }) {
  const [newChildText, setNewChildText] = useState("");
  const newChildInputRef = useRef(null);
  const skipBlurAddRef = useRef(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [editingChildId, setEditingChildId] = useState(null);
  const [childNameDraft, setChildNameDraft] = useState("");
  const children = subtask.children || [];

  const childDrag = useDrag(children, (reordered) => onReorderChildren(subtask.id, reordered));

  const addChild = () => {
    if (skipBlurAddRef.current) {
      skipBlurAddRef.current = false;
      return;
    }
    const text = newChildText.trim();
    if (!text) return;
    onAddChild(subtask.id, text);
    setNewChildText("");
  };

  const addChildAndContinue = () => {
    const text = newChildText.trim();
    if (!text) return;
    skipBlurAddRef.current = true;
    onAddChild(subtask.id, text);
    setNewChildText("");
    requestAnimationFrame(() => {
      newChildInputRef.current?.focus();
    });
  };

  const commitRename = () => {
    const text = nameDraft.trim();
    if (text) onRename(subtask.id, text);
    setEditingName(false);
  };

  const commitChildRename = (childId) => {
    const text = childNameDraft.trim();
    if (text) onRenameChild(subtask.id, childId, text);
    setEditingChildId(null);
  };

  return (
    <div
      className={[
        "relative rounded-sm transition-colors",
        isDragging ? "opacity-40" : "",
        dropMode === "into" ? "bg-gray-100/70 dark:bg-gray-800/70" : "",
      ].join(" ")}
      {...containerDragProps}
    >
      {dropMode === "before" ? <div className="absolute -top-1 left-0 right-0 h-0.5 bg-gray-500 dark:bg-gray-300 rounded-full" /> : null}
      {dropMode === "after" ? <div className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gray-500 dark:bg-gray-300 rounded-full" /> : null}
      <div className={ROW_CLS} {...(editingName ? {} : dragHandleProps)}>
        {editing && <span className={DRAG_CLS}>⠿</span>}
        <SubtaskCheckbox task={subtask} onCycle={onToggle} />
        {editingName ? (
          <input
            autoFocus
            className="text-xs flex-1 min-w-0 border border-gray-300 dark:border-gray-600 rounded px-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commitRename(); } if (e.key === "Escape") setEditingName(false); }}
          />
        ) : (
          <span
            className={`text-xs flex-1 min-w-0 ${subtask.done ? "line-through text-gray-400 dark:text-gray-600" : "text-gray-700 dark:text-gray-300"} ${editing ? "cursor-text" : ""}`}
            onDoubleClick={editing ? () => { setNameDraft(subtask.text); setEditingName(true); } : undefined}
          >
            {subtask.text}
          </span>
        )}
        {editing && !editingName && <button type="button" onClick={onDelete} className={DEL_BTN}>×</button>}
      </div>

      {!subtask.done && (children.length > 0 || editing) && (
        <div className="ml-5 mt-0.5 space-y-0.5 border-l border-gray-100 dark:border-gray-800 pl-2">
          {children.map((child, i) => (
            <div key={child.id} className={`${ROW_CLS} ${childDrag.dragIdx === i ? "opacity-40" : ""}`}
              {...(editing && editingChildId !== child.id ? childDrag.getProps(i) : {})}>
              {editing && <span className={DRAG_CLS}>⠿</span>}
              <SubtaskCheckbox task={child} onCycle={() => onToggleChild(subtask.id, child.id)} />
              {editingChildId === child.id ? (
                <input
                  autoFocus
                  className="text-xs flex-1 min-w-0 border border-gray-300 dark:border-gray-600 rounded px-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                  value={childNameDraft}
                  onChange={(e) => setChildNameDraft(e.target.value)}
                  onBlur={() => commitChildRename(child.id)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commitChildRename(child.id); } if (e.key === "Escape") setEditingChildId(null); }}
                />
              ) : (
                <span
                  className={`text-xs flex-1 min-w-0 ${child.done ? "line-through text-gray-400 dark:text-gray-600" : "text-gray-600 dark:text-gray-400"} ${editing ? "cursor-text" : ""}`}
                  onDoubleClick={editing ? () => { setChildNameDraft(child.text); setEditingChildId(child.id); } : undefined}
                >
                  {child.text}
                </span>
              )}
              {editing && editingChildId !== child.id && <button type="button" onClick={() => onDeleteChild(subtask.id, child.id)} className={DEL_BTN}>×</button>}
            </div>
          ))}
          {editing && (
            <div className="pt-0.5">
              <input ref={newChildInputRef} className={CHILD_INPUT} value={newChildText}
                onChange={(e) => setNewChildText(e.target.value)}
                onBlur={addChild}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addChildAndContinue(); } }}
                placeholder="add sub-task..." />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SubtaskList({ subtasks, onUpdate, assignmentId, editing }) {
  const [newText, setNewText] = useState("");
  const [dropIndicator, setDropIndicator] = useState(null);
  const [draggedTaskId, setDraggedTaskId] = useState(null);

  const displayed = subtasks || [];

  const updateSubtasks = (updated) => onUpdate(assignmentId, { subtasks: updated });

  const toggle = (id) => updateSubtasks((subtasks || []).map((s) => s.id === id ? cycleTaskState(s) : s));
  const remove = (id) => updateSubtasks((subtasks || []).filter((s) => s.id !== id));
  const add = () => {
    const text = newText.trim(); if (!text) return;
    updateSubtasks([...(subtasks || []), createEmptyTask(text)]);
    setNewText("");
  };

  const toggleChild = (sid, cid) => updateSubtasks((subtasks || []).map((s) =>
    s.id === sid ? { ...s, children: (s.children || []).map((c) => c.id === cid ? cycleTaskState(c) : c) } : s));
  const deleteChild = (sid, cid) => updateSubtasks((subtasks || []).map((s) =>
    s.id === sid ? { ...s, children: (s.children || []).filter((c) => c.id !== cid) } : s));
  const addChild = (sid, text) => updateSubtasks((subtasks || []).map((s) =>
    s.id === sid ? { ...s, children: [...(s.children || []), createEmptyChild(text)] } : s));
  const reorderChildren = (sid, children) => updateSubtasks((subtasks || []).map((s) =>
    s.id === sid ? { ...s, children } : s));
  const rename = (id, text) => updateSubtasks((subtasks || []).map((s) =>
    s.id === id ? { ...s, text } : s));
  const renameChild = (sid, cid, text) => updateSubtasks((subtasks || []).map((s) =>
    s.id === sid ? { ...s, children: (s.children || []).map((c) => c.id === cid ? { ...c, text } : c) } : s));

  const getDropMode = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const y = event.clientY - rect.top;
    if (y < rect.height * 0.28) return "before";
    if (y > rect.height * 0.72) return "after";
    return "into";
  };

  const clearDragIndicator = () => {
    setDropIndicator(null);
    setDraggedTaskId(null);
  };

  if (displayed.length === 0 && !editing) return null;

  return (
    <div className="space-y-1 pt-1.5 mt-1 border-t border-gray-100 dark:border-gray-800">
      {displayed.map((s, i) => (
        (() => {
          const handleDragProps = editing ? {
            draggable: true,
            onDragStart: (e) => {
              setDraggedTaskId(s.id);
              e.dataTransfer.effectAllowed = "move";
            },
            onDragEnd: () => {
              clearDragIndicator();
            },
          } : {};
          return (
            <SubtaskItem
              key={s.id}
              subtask={s}
              onToggle={() => toggle(s.id)}
              onDelete={() => remove(s.id)}
              onToggleChild={toggleChild}
              onDeleteChild={deleteChild}
              onAddChild={addChild}
              onReorderChildren={reorderChildren}
              onRename={rename}
              onRenameChild={renameChild}
              editing={editing}
              isDragging={draggedTaskId === s.id}
              dragHandleProps={handleDragProps}
              containerDragProps={editing ? {
                onDragOver: (e) => {
                  e.preventDefault();
                  if (!draggedTaskId || draggedTaskId === s.id) return;
                  setDropIndicator({ overIndex: i, mode: getDropMode(e) });
                },
                onDrop: (e) => {
                  e.preventDefault();
                  if (!draggedTaskId || draggedTaskId === s.id) {
                    clearDragIndicator();
                    return;
                  }
                  const mode = getDropMode(e);
                  updateSubtasks(moveTopLevelTask(displayed, draggedTaskId, s.id, mode));
                  clearDragIndicator();
                },
              } : {}}
              dropMode={dropIndicator?.overIndex === i ? dropIndicator.mode : null}
            />
          );
        })()
      ))}
      {editing && (
        <div className="pt-0.5">
          <input
            className="w-full max-w-[10rem] text-xs border border-gray-200 dark:border-gray-700 rounded px-1.5 py-0.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            onBlur={add}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
            placeholder="add task..."
          />
        </div>
      )}
    </div>
  );
}

function AssignmentCard({ a, onUpdate, onDelete, done = false }) {
  const [isEditing, setIsEditing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState({
    due_date: a.due_date || "",
    due_time: a.due_time || "",
    status: a.status || "not started",
    length: a.length || "medium",
    notes: a.notes || "",
  });

  useEffect(() => {
    if (!isEditing) {
      setDraft({
        due_date: a.due_date || "",
        due_time: a.due_time || "",
        status: a.status || "not started",
        length: a.length || "medium",
        notes: a.notes || "",
      });
    }
  }, [a, isEditing]);

  const setDraftField = (key) => (e) => setDraft((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSave = () => {
    onUpdate(a.id, {
      due_date: draft.due_date,
      due_time: draft.due_time,
      status: draft.status,
      length: draft.length,
      notes: draft.notes.trim(),
    });
    setIsEditing(false);
  };

  const fmtTime = (t) => t ? new Date(`1970-01-01T${t}`).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : null;

  if (done && !expanded) {
    return (
      <div
        className="p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 space-y-2 opacity-35 cursor-pointer hover:opacity-50 transition-opacity"
        onClick={() => setExpanded(true)}
      >
        <div className="flex items-center gap-2 min-w-0">
          {a.starred ? <StarIcon className="w-4 h-4 text-white flex-shrink-0" /> : null}
          <div className="font-medium text-gray-900 dark:text-gray-100 text-sm leading-snug truncate">{a.title || "(untitled)"}</div>
        </div>
        <div className="flex flex-wrap gap-1">
          <Pill className={statusTone(a.status)}>{a.status}</Pill>
          <Pill className={lengthTone(a.length)}>{a.length}</Pill>
        </div>
      </div>
    );
  }

  if (done && expanded) {
    return (
      <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 space-y-2 opacity-60">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {a.starred ? <StarIcon className="w-4 h-4 text-white flex-shrink-0" /> : null}
            <div className="font-medium text-gray-900 dark:text-gray-100 text-sm leading-snug truncate">{a.title || "(untitled)"}</div>
          </div>
          <button type="button" onClick={() => { setExpanded(false); setIsEditing(false); }}
            className="text-gray-400 dark:text-gray-600 hover:text-gray-700 dark:hover:text-gray-300 text-sm leading-none flex-shrink-0">×</button>
        </div>
        <div className="flex flex-wrap gap-1">
          <Pill className={statusTone(a.status)}>{a.status}</Pill>
          <Pill className={lengthTone(a.length)}>{a.length}</Pill>
        </div>
        <div className="text-xs text-gray-500 dark:text-gray-400">
          due: {a.due_date || "no due date"}{fmtTime(a.due_time) ? ` at ${fmtTime(a.due_time)}` : ""}
        </div>
        {a.notes && !isEditing && (
          <div className="text-xs text-gray-500 dark:text-gray-400 whitespace-pre-wrap line-clamp-2">{a.notes}</div>
        )}
        <SubtaskList subtasks={a.subtasks} onUpdate={onUpdate} assignmentId={a.id} editing={isEditing} />
        <div className="flex items-center gap-1.5 pt-1">
          <button type="button"
            className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
            onClick={() => isEditing ? handleSave() : setIsEditing(true)}>
            {isEditing ? "save" : "edit"}
          </button>
        </div>
        {isEditing && (
          <div className="space-y-2 pt-1">
            <input type="date" className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
              value={draft.due_date} onChange={setDraftField("due_date")} />
            <input type="time" className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
              value={draft.due_time} onChange={setDraftField("due_time")} />
            <select className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
              value={draft.status} onChange={setDraftField("status")}>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
              value={draft.length} onChange={setDraftField("length")}>
              {LENGTHS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
            <textarea className="w-full min-h-[64px] text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              value={draft.notes} onChange={setDraftField("notes")} placeholder="notes..." />
            <button type="button" className="text-xs px-2 py-1 rounded border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
              onClick={() => onDelete(a.id)}>delete</button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 space-y-2">
        <div className="flex items-center gap-2 min-w-0">
          {a.starred ? <StarIcon className="w-4 h-4 text-white flex-shrink-0" /> : null}
          <div className="font-medium text-gray-900 dark:text-gray-100 text-sm leading-snug truncate">{a.title || "(untitled)"}</div>
        </div>

      <div className="flex flex-wrap gap-1">
        <Pill className={statusTone(a.status)}>{a.status}</Pill>
        <Pill className={lengthTone(a.length)}>{a.length}</Pill>
      </div>

      <div className="text-xs text-gray-500 dark:text-gray-400">
        due: {a.due_date || "no due date"}{fmtTime(a.due_time) ? ` at ${fmtTime(a.due_time)}` : ""}
      </div>

      {!isEditing && a.notes ? (
        <div className="text-xs text-gray-500 dark:text-gray-400 whitespace-pre-wrap line-clamp-2">{a.notes}</div>
      ) : null}

      <div className="flex items-center gap-1.5 flex-wrap pt-1">
        <button type="button"
          className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
          onClick={() => onUpdate(a.id, { status: "done" })}>
          done
        </button>
        <button type="button"
          className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
          onClick={() => isEditing ? handleSave() : setIsEditing(true)}>
          {isEditing ? "save" : "edit"}
        </button>
        {isEditing && (
          <button type="button" className="text-xs px-2 py-1 rounded border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
            onClick={() => onDelete(a.id)}>delete</button>
        )}
      </div>

      {isEditing && (
        <div className="space-y-2 pt-1">
          <input type="date" className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
            value={draft.due_date} onChange={setDraftField("due_date")} />
          <input type="time" className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
            value={draft.due_time} onChange={setDraftField("due_time")} />
          <select className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
            value={draft.status} onChange={setDraftField("status")}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
            value={draft.length} onChange={setDraftField("length")}>
            {LENGTHS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <textarea className="w-full min-h-[64px] text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            value={draft.notes} onChange={setDraftField("notes")} placeholder="notes..." />
        </div>
      )}

      <SubtaskList subtasks={a.subtasks} onUpdate={onUpdate} assignmentId={a.id} editing={isEditing} />
    </div>
  );
}

function MiniCalendar() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  const { cells, monthLabel } = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return {
      cells,
      monthLabel: new Date(year, month).toLocaleString("default", { month: "short" }) + " " + year,
    };
  }, [year, month]);

  const isToday = (d) =>
    d && today.getFullYear() === year && today.getMonth() === month && today.getDate() === d;

  const prev = () => { if (month === 0) { setMonth(11); setYear((y) => y - 1); } else setMonth((m) => m - 1); };
  const next = () => { if (month === 11) { setMonth(0); setYear((y) => y + 1); } else setMonth((m) => m + 1); };

  return (
    <div className="w-44 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2">
      <div className="flex items-center justify-between mb-1.5">
        <button onClick={prev} className="text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-100 px-1 text-sm leading-none">‹</button>
        <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{monthLabel}</span>
        <button onClick={next} className="text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-100 px-1 text-sm leading-none">›</button>
      </div>
      <div className="grid grid-cols-7">
        {["S","M","T","W","T","F","S"].map((d, i) => (
          <div key={i} className="text-center text-[9px] text-gray-400 dark:text-gray-500 pb-0.5">{d}</div>
        ))}
        {cells.map((d, i) => (
          <div key={i} className={`text-center text-[10px] h-5 flex items-center justify-center rounded-full mx-auto w-5
            ${isToday(d) ? "bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-900 font-semibold" : "text-gray-700 dark:text-gray-300"}`}>
            {d ?? ""}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ColumnsView({ assignments, onUpdate, onDelete }) {
  const classes = useMemo(() => activeClasses(assignments), [assignments]);

  const byClass = useMemo(() => {
    const map = {};
    for (const cls of classes) {
      const forClass = (assignments || []).filter((a) => a.class === cls);

      const dated = forClass
        .filter((a) => a.status !== "done" && parseDue(a.due_date) !== null)
        .sort((a, b) => parseDue(a.due_date) - parseDue(b.due_date));

      const undated = forClass
        .filter((a) => a.status !== "done" && parseDue(a.due_date) === null)
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

      const done = forClass
        .filter((a) => a.status === "done")
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

      const active = [...dated, ...undated];
      const remaining = Math.max(0, 5 - active.length);
      map[cls] = { active, done: done.slice(0, remaining) };
    }
    return map;
  }, [assignments, classes]);

  return (
    <div className="relative">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-start">
      {classes.map((cls) => {
        const { active, done } = byClass[cls] || { active: [], done: [] };
        return (
          <div key={cls} className="space-y-2">
            <div className={`px-3 py-2 rounded-lg border-b-2 ${classHeaderBorder(cls)} bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700`}>
              <Pill className={classTone(cls)}>{cls}</Pill>
              <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {classTerm(cls)} · {active.length} remaining
              </div>
            </div>

            {active.length === 0 && done.length === 0 ? (
              <div className="px-3 py-4 rounded-lg border border-dashed border-gray-200 dark:border-gray-700 text-xs text-gray-400 dark:text-gray-500 text-center">
                all clear
              </div>
            ) : (
              <div className="space-y-2">
                {active.map((a) => (
                  <AssignmentCard
                    key={a.id}
                    a={a}
                    onUpdate={onUpdate}
                    onDelete={onDelete}
                    done={false}
                  />
                ))}
                {done.map((a) => (
                  <AssignmentCard
                    key={a.id}
                    a={a}
                    onUpdate={onUpdate}
                    onDelete={onDelete}
                    done={true}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>

    <div className="fixed bottom-6 right-8">
      <MiniCalendar />
    </div>
    </div>
  );
}
