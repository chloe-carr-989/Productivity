import { useEffect, useMemo, useState } from "react";
import ListView from "./views/List";
import CalendarView from "./views/Calendar";
import ColumnsView from "./views/Columns";
import { bulletStatusFromState, normalizeSubtasks, taskState } from "./views/taskTreeUtils";
import { CLASSES, activeClasses, classTone } from "./classes";
import ClassOptions from "./ClassOptions";

const STATUSES = ["not started", "just started", "almost done", "done"];
const LENGTHS = ["short", "medium", "long"];

const API_BASE = "http://localhost:5500";

function parseDue(due_date) {
  if (!due_date) return null;
  const t = new Date(`${due_date}T23:59:59`).getTime();
  return Number.isFinite(t) ? t : null;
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

function fromApi(row) {
  return {
    id: row.id,
    title: row.title || "",
    class: row.course || CLASSES[0],
    status: row.status || "not started",
    length: row.length || "medium",
    due_date: row.due_date ? String(row.due_date).slice(0, 10) : "",
    due_time: row.due_time || "",
    notes: row.notes || "",
    starred: Boolean(row.starred),
    subtasks: normalizeSubtasks(Array.isArray(row.subtasks) ? row.subtasks : []),
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
  };
}

function toApi(patch) {
  const out = {};
  if ("title" in patch) out.title = patch.title;
  if ("class" in patch) out.course = patch.class;
  if ("status" in patch) out.status = patch.status;
  if ("length" in patch) out.length = patch.length;
  if ("due_date" in patch) out.due_date = patch.due_date ? String(patch.due_date).slice(0, 10) : null;
  if ("due_time" in patch) out.due_time = patch.due_time || null;
  if ("notes" in patch) out.notes = patch.notes;
  if ("starred" in patch) out.starred = Boolean(patch.starred);
  if ("subtasks" in patch) out.subtasks = patch.subtasks;
  return out;
}

async function fetchJson(url, opts) {
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error((data && data.error) || `request failed: ${res.status}`);
  return data;
}

function ViewTab({ label, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded text-sm border transition-colors ${
        active
          ? "bg-gray-900 text-white border-gray-900 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-800"
          : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300"
      }`}
    >
      {label}
    </button>
  );
}

const FIELD_CLS = "w-full border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100";
const SIDEBAR_CLS = "w-full border border-gray-200 dark:border-gray-700 rounded px-2 py-1 text-xs bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100";

export default function Assignments() {
  const [items, setItems] = useState([]);

  const [form, setForm] = useState({
    title: "", due_date: "", due_time: "", status: "not started", class: CLASSES[0], length: "medium", notes: "",
  });
  const [showAdd, setShowAdd] = useState(false);

  const [bulkText, setBulkText] = useState("");
  const [bulkClass, setBulkClass] = useState(CLASSES[0]);
  const [bulkLength, setBulkLength] = useState("medium");
  const [showBulk, setShowBulk] = useState(false);

  const [view, setView] = useState("calendar");
  const [calendarSelectedId, setCalendarSelectedId] = useState(null);

  // Sidebar inline edit state
  const [editingCls, setEditingCls] = useState(null);
  const [sidebarDraft, setSidebarDraft] = useState({});

  const openSidebarEdit = (a, cls) => {
    setEditingCls(cls);
    setSidebarDraft({ due_date: a.due_date || "", due_time: a.due_time || "", status: a.status, length: a.length, notes: a.notes || "" });
  };
  const saveSidebarEdit = (id) => {
    updateAssignment(id, sidebarDraft);
    setEditingCls(null);
  };

  // Reset forms when switching views
  useEffect(() => {
    setShowAdd(false);
    setShowBulk(false);
  }, [view]);

  useEffect(() => {
    (async () => {
      const rows = await fetchJson(`${API_BASE}/api/assignments`);
      setItems(Array.isArray(rows) ? rows.map(fromApi) : []);
    })();
  }, []);

  const sortedAll = useMemo(() => {
    const copy = [...items];
    copy.sort((a, b) => {
      const ad = parseDue(a.due_date), bd = parseDue(b.due_date);
      if (ad === null && bd === null) return (a.createdAt || 0) - (b.createdAt || 0);
      if (ad === null) return 1;
      if (bd === null) return -1;
      return ad - bd;
    });
    return copy;
  }, [items]);

  const upcoming = useMemo(() => sortedAll.filter((a) => a.status !== "done"), [sortedAll]);
  const finished = useMemo(() => sortedAll.filter((a) => a.status === "done"), [sortedAll]);

  const sidebarClasses = useMemo(() => activeClasses(items), [items]);

  const nextByClass = useMemo(() => {
    const map = {};
    for (const cls of sidebarClasses) {
      const forClass = upcoming.filter((a) => a.class === cls);
      map[cls] = forClass.length ? forClass[0] : null;
    }
    return map;
  }, [upcoming, sidebarClasses]);

  const createAssignment = async (data) => {
    const title = (data.title || "").trim();
    if (!title) return;
    const created = await fetchJson(`${API_BASE}/api/assignments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toApi({ ...data, title })),
    });
    const item = fromApi(created);
    setItems((prev) => [item, ...prev]);
    return item;
  };

  const addAssignment = async (e) => {
    e.preventDefault();
    await createAssignment(form);
    setForm((prev) => ({ ...prev, title: "", notes: "", due_date: "", due_time: "" }));
    setShowAdd(false);
  };

  const bulkAddAssignments = async (e) => {
    e.preventDefault();
    const lines = bulkText.split("\n").map((s) => s.trim()).filter(Boolean);
    if (!lines.length) return;
    await Promise.all(lines.map((title) =>
      fetchJson(`${API_BASE}/api/assignments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toApi({ title, class: bulkClass, status: "not started", length: bulkLength, due_date: "", notes: "" })),
      })
    ));
    const rows = await fetchJson(`${API_BASE}/api/assignments`);
    setItems(Array.isArray(rows) ? rows.map(fromApi) : []);
    setBulkText("");
    setShowBulk(false);
  };

  const updateAssignment = async (id, patch) => {
    const current = items.find((a) => a.id === id);
    const nextLocal = current ? { ...current, ...patch } : patch;
    if (nextLocal.status === "done") nextLocal.starred = false;
    setItems((prev) => prev.map((a) => (a.id === id ? nextLocal : a)));
    const updated = await fetchJson(`${API_BASE}/api/assignments/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toApi(nextLocal)),
    });
    setItems((prev) => prev.map((a) => (a.id === id ? fromApi(updated) : a)));
    if (patch.subtasks && current?.subtasks) {
      syncSubtaskDoneToBullets(id, current.subtasks, patch.subtasks).catch(console.error);
    }
  };

  async function syncSubtaskDoneToBullets(assignmentId, oldSubtasks, newSubtasks) {
    // Collect which subtask/child IDs changed state (unchecked / partial / done)
    const changed = [];
    for (const newTask of newSubtasks) {
      const oldTask = oldSubtasks.find((t) => t.id === newTask.id);
      if (!oldTask) continue;
      if (taskState(newTask) !== taskState(oldTask)) {
        changed.push({ subtaskId: newTask.id, childId: null, state: taskState(newTask) });
      }
      for (const newChild of newTask.children || []) {
        const oldChild = (oldTask.children || []).find((c) => c.id === newChild.id);
        if (!oldChild) continue;
        if (taskState(newChild) !== taskState(oldChild)) {
          changed.push({ subtaskId: newTask.id, childId: newChild.id, state: taskState(newChild) });
        }
      }
    }
    if (changed.length === 0) return;

    const todos = await fetchJson(`${API_BASE}/api/todos/`);
    for (const todo of Array.isArray(todos) ? todos : []) {
      let modified = false;
      const sections = (todo.sections || []).map((section) => ({
        ...section,
        bullets: section.bullets.map((bullet) => {
          if (!bullet.linkedTasks?.length) return bullet;
          const match = changed.find((c) =>
            bullet.linkedTasks.some((l) => l.assignmentId === assignmentId && l.subtaskId === c.subtaskId && (l.childId ?? null) === c.childId)
          );
          if (!match) return bullet;
          modified = true;
          return { ...bullet, status: bulletStatusFromState(match.state) };
        }),
      }));
      if (modified) {
        fetchJson(`${API_BASE}/api/todos/${todo.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ date: todo.date, end_date: todo.end_date || null, title: todo.title || "", sections }),
        }).catch(console.error);
      }
    }
  }

  const deleteAssignment = async (id) => {
    if (calendarSelectedId === id) setCalendarSelectedId(null);
    setItems((prev) => prev.filter((a) => a.id !== id));
    await fetchJson(`${API_BASE}/api/assignments/${id}`, { method: "DELETE" });
  };

  // PageLayout's main has p-6 (24px top + 24px bottom = 48px). Own the full height here.
  // mr-[-1.5rem] cancels PageLayout's pr-6 so scrollbars reach the viewport right edge.
  return (
    <div className="flex flex-col overflow-hidden" style={{ height: "calc(100% + 1.5rem)", marginRight: "-1.5rem", marginBottom: "-1.5rem" }}>

      {/* Always-visible header — pr-6 restores right padding for content */}
      <div className="flex items-center justify-between gap-4 flex-wrap pb-4 flex-shrink-0 border-b border-gray-100 dark:border-gray-800 pr-6">
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Assignments</h2>
        <div className="flex items-center gap-1.5">
          <ViewTab label="calendar view" active={view === "calendar"} onClick={() => setView("calendar")} />
          <ViewTab label="class view"    active={view === "columns"}  onClick={() => setView("columns")} />
          <ViewTab label="list view"     active={view === "list"}     onClick={() => setView("list")} />
        </div>
      </div>

      {/* ── CALENDAR VIEW ─────────────────────────────────────── */}
      {view === "calendar" && (
        <div className="flex-1 min-h-0 pt-4 pr-6">
          <CalendarView
            assignments={items}
            onAdd={createAssignment}
            onUpdate={updateAssignment}
            onDelete={deleteAssignment}
            selectedId={calendarSelectedId}
            onSelectIdChange={setCalendarSelectedId}
          />
        </div>
      )}

      {/* ── LIST VIEW ─────────────────────────────────────────── */}
      {view === "list" && (
        <div className="flex-1 min-h-0 flex overflow-hidden pt-3 pr-6">

          {/* Scrollable list — scrollbar appears at this div's right edge, between list and sidebar */}
          <div className="flex-1 min-w-0 overflow-y-auto pr-3">
            <ListView upcoming={upcoming} finished={finished} onUpdate={updateAssignment} onDelete={deleteAssignment} />
          </div>

          {/* Sidebar — static (only the list div scrolls) */}
          <div className="w-72 flex-shrink-0 hidden lg:block pl-1">
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3 space-y-3">

              {/* Add buttons */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <button
                    type="button"
                    className="px-3 py-1.5 rounded text-sm bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
                    onClick={() => { setShowAdd((v) => !v); setShowBulk(false); }}
                  >
                    add assignment
                  </button>
                  <button
                    type="button"
                    className="px-2 py-1.5 rounded text-sm text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                    onClick={() => { setShowBulk((v) => !v); setShowAdd(false); }}
                  >
                    add bulk
                  </button>
                </div>

                {showAdd && (
                  <form onSubmit={addAssignment} className="space-y-1.5">
                    <input className={SIDEBAR_CLS} value={form.title}
                      onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder="title" autoFocus />
                    <select className={SIDEBAR_CLS} value={form.class}
                      onChange={(e) => setForm((p) => ({ ...p, class: e.target.value }))}>
                      <ClassOptions />
                    </select>
                    <select className={SIDEBAR_CLS} value={form.status}
                      onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <select className={SIDEBAR_CLS} value={form.length}
                      onChange={(e) => setForm((p) => ({ ...p, length: e.target.value }))}>
                      {LENGTHS.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                    <input type="date" className={SIDEBAR_CLS} value={form.due_date}
                      onChange={(e) => setForm((p) => ({ ...p, due_date: e.target.value }))} />
                    <input type="time" className={SIDEBAR_CLS} value={form.due_time}
                      onChange={(e) => setForm((p) => ({ ...p, due_time: e.target.value }))} />
                    <input className={SIDEBAR_CLS} value={form.notes}
                      onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                      placeholder="notes (optional)" />
                    <div className="flex justify-end gap-2">
                      <button type="button" className="px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs"
                        onClick={() => setShowAdd(false)}>cancel</button>
                      <button type="submit" className="px-2 py-1 rounded bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-800 dark:text-gray-100 text-xs">
                        save</button>
                    </div>
                  </form>
                )}

                {showBulk && (
                  <form onSubmit={bulkAddAssignments} className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs text-gray-600 dark:text-gray-300">class</span>
                      <select className="text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
                        value={bulkClass} onChange={(e) => setBulkClass(e.target.value)}>
                        <ClassOptions />
                      </select>
                      <span className="text-xs text-gray-600 dark:text-gray-300">length</span>
                      <select className="text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
                        value={bulkLength} onChange={(e) => setBulkLength(e.target.value)}>
                        {LENGTHS.map((l) => <option key={l} value={l}>{l}</option>)}
                      </select>
                    </div>
                    <textarea
                      className="w-full min-h-[100px] border border-gray-200 dark:border-gray-700 rounded px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-xs"
                      value={bulkText} onChange={(e) => setBulkText(e.target.value)}
                      placeholder={"one assignment per line"} />
                    <div className="flex justify-end gap-2">
                      <button type="button" className="px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs"
                        onClick={() => setShowBulk(false)}>cancel</button>
                      <button type="submit" className="px-2 py-1 rounded bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-800 dark:text-gray-100 text-xs">
                        add lines</button>
                    </div>
                  </form>
                )}
              </div>

              {/* Divider */}
              <div className="border-t border-gray-100 dark:border-gray-800" />

              {/* Next up */}
              <div>
                <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">next up</div>
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {sidebarClasses.map((cls) => {
                    const a = nextByClass[cls];
                    const isEditingThis = editingCls === cls;
                    return (
                      <div key={cls} className="py-2">
                        {/* Class pill */}
                        <Pill className={classTone(cls)}>{cls}</Pill>
                        {/* Date/time under pill — brighter */}
                        {a && (
                          <div className="text-xs text-gray-600 dark:text-gray-300 mt-0.5 tabular-nums">
                            {a.due_date || "no date"}{a.due_time ? ` · ${a.due_time}` : ""}
                          </div>
                        )}
                        {/* Title + buttons */}
                        {a ? (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="flex-1 min-w-0 text-xs text-gray-800 dark:text-gray-200 truncate">
                              {a.title}
                            </span>
                            <button type="button"
                              className="text-xs px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 flex-shrink-0"
                              onClick={() => isEditingThis ? setEditingCls(null) : openSidebarEdit(a, cls)}>
                              {isEditingThis ? "close" : "edit"}
                            </button>
                            <button type="button"
                              className="text-xs px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 flex-shrink-0"
                              onClick={() => updateAssignment(a.id, { status: "done" })}>
                              done
                            </button>
                          </div>
                        ) : (
                          <div className="text-xs text-gray-400 dark:text-gray-600 mt-0.5">—</div>
                        )}
                        {/* Inline edit form */}
                        {isEditingThis && a && (
                          <div className="mt-2 space-y-1.5">
                            <input type="date" className={SIDEBAR_CLS}
                              value={sidebarDraft.due_date}
                              onChange={(e) => setSidebarDraft((p) => ({ ...p, due_date: e.target.value }))} />
                            <input type="time" className={SIDEBAR_CLS}
                              value={sidebarDraft.due_time}
                              onChange={(e) => setSidebarDraft((p) => ({ ...p, due_time: e.target.value }))} />
                            <select className={SIDEBAR_CLS} value={sidebarDraft.status}
                              onChange={(e) => setSidebarDraft((p) => ({ ...p, status: e.target.value }))}>
                              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                            </select>
                            <select className={SIDEBAR_CLS} value={sidebarDraft.length}
                              onChange={(e) => setSidebarDraft((p) => ({ ...p, length: e.target.value }))}>
                              {LENGTHS.map((l) => <option key={l} value={l}>{l}</option>)}
                            </select>
                            <textarea className={`${SIDEBAR_CLS} min-h-[60px]`}
                              value={sidebarDraft.notes}
                              onChange={(e) => setSidebarDraft((p) => ({ ...p, notes: e.target.value }))}
                              placeholder="notes..." />
                            <div className="flex justify-end gap-2 pt-1">
                              <button type="button" className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                                onClick={() => setEditingCls(null)}>cancel</button>
                              <button type="button" className="text-xs px-2 py-1 rounded bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-800 dark:text-gray-100"
                                onClick={() => saveSidebarEdit(a.id)}>save</button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>

        </div>
      )}

      {/* ── COLUMNS VIEW ──────────────────────────────────────── */}
      {view === "columns" && (
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden pt-3 pr-6">
          {/* Outlined + at top right, matching calendar style */}
          <div className="flex justify-end mb-2">
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="w-6 h-6 flex items-center justify-center rounded ring-1 ring-gray-300 dark:ring-gray-600 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:ring-gray-500 dark:hover:ring-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-base leading-none"
              title="add assignment"
            >
              <span className="-translate-y-[2px] inline-block">+</span>
            </button>
          </div>

          {showAdd && (
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4 mb-4">
              <form onSubmit={addAssignment}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">title</label>
                    <input className={FIELD_CLS} value={form.title}
                      onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder="e.g., hw 3: decision trees" autoFocus />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">class</label>
                    <select className={FIELD_CLS} value={form.class}
                      onChange={(e) => setForm((p) => ({ ...p, class: e.target.value }))}>
                      <ClassOptions />
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">due date (optional)</label>
                    <input type="date" className={FIELD_CLS} value={form.due_date}
                      onChange={(e) => setForm((p) => ({ ...p, due_date: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">status</label>
                    <select className={FIELD_CLS} value={form.status}
                      onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">length</label>
                    <select className={FIELD_CLS} value={form.length}
                      onChange={(e) => setForm((p) => ({ ...p, length: e.target.value }))}>
                      {LENGTHS.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                </div>
                <div className="mt-3 flex justify-end gap-2">
                  <button type="button" className="px-3 py-2 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                    onClick={() => setShowAdd(false)}>cancel</button>
                  <button type="submit" className="px-4 py-2 rounded bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700">
                    save</button>
                </div>
              </form>
            </div>
          )}

          <ColumnsView assignments={items} onUpdate={updateAssignment} onDelete={deleteAssignment} />
        </div>
      )}
    </div>
  );
}
