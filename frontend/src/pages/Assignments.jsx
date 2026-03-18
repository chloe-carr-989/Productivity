import { useEffect, useMemo, useState } from "react";
import ListView from "./views/List";
import CalendarView from "./views/Calendar";
import ColumnsView from "./views/Columns";

const CLASSES = ["AI/ML", "Principles", "Software dev", "Data mining", "Computer org"];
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

function classTone(cls) {
  const tones = {
    "AI/ML": "bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-200",
    Principles: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-200",
    "Software dev": "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-200",
    "Data mining": "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-200",
    "Computer org": "bg-lime-100 text-lime-800 dark:bg-lime-900/30 dark:text-lime-200",
  };
  return tones[cls] || "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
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
    class: row.course || "AI/ML",
    status: row.status || "not started",
    length: row.length || "medium",
    due_date: row.due_date ? String(row.due_date).slice(0, 10) : "",
    notes: row.notes || "",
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
  if ("notes" in patch) out.notes = patch.notes;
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
          ? "bg-gray-900 text-white border-gray-900 dark:bg-gray-100 dark:text-gray-900 dark:border-gray-100"
          : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300"
      }`}
    >
      {label}
    </button>
  );
}

const FIELD_CLS = "w-full border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100";

export default function Assignments() {
  const [items, setItems] = useState([]);

  const [form, setForm] = useState({
    title: "", due_date: "", status: "not started", class: "AI/ML", length: "medium", notes: "",
  });
  const [showAdd, setShowAdd] = useState(false);

  const [bulkText, setBulkText] = useState("");
  const [bulkClass, setBulkClass] = useState("Principles");
  const [bulkLength, setBulkLength] = useState("medium");
  const [showBulk, setShowBulk] = useState(false);

  const [view, setView] = useState("list");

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

  const nextByClass = useMemo(() => {
    const map = {};
    for (const cls of CLASSES) {
      const forClass = upcoming.filter((a) => a.class === cls);
      map[cls] = forClass.length ? forClass[0] : null;
    }
    return map;
  }, [upcoming]);

  const createAssignment = async (data) => {
    const title = (data.title || "").trim();
    if (!title) return;
    const created = await fetchJson(`${API_BASE}/api/assignments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toApi({ ...data, title })),
    });
    setItems((prev) => [fromApi(created), ...prev]);
  };

  const addAssignment = async (e) => {
    e.preventDefault();
    await createAssignment(form);
    setForm((prev) => ({ ...prev, title: "", notes: "", due_date: "" }));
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
    setItems((prev) => prev.map((a) => (a.id === id ? nextLocal : a)));
    const updated = await fetchJson(`${API_BASE}/api/assignments/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toApi(nextLocal)),
    });
    setItems((prev) => prev.map((a) => (a.id === id ? fromApi(updated) : a)));
  };

  const deleteAssignment = async (id) => {
    setItems((prev) => prev.filter((a) => a.id !== id));
    await fetchJson(`${API_BASE}/api/assignments/${id}`, { method: "DELETE" });
  };

  // PageLayout's main has p-6 (24px top + 24px bottom = 48px). Own the full height here.
  return (
    <div className="flex flex-col overflow-hidden" style={{ height: "calc(100vh - 48px)" }}>

      {/* Always-visible header */}
      <div className="flex items-center justify-between gap-4 flex-wrap pb-4 flex-shrink-0 border-b border-gray-100 dark:border-gray-800">
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Assignments</h2>
        <div className="flex items-center gap-1.5">
          <ViewTab label="list view"     active={view === "list"}     onClick={() => setView("list")} />
          <ViewTab label="calendar view" active={view === "calendar"} onClick={() => setView("calendar")} />
          <ViewTab label="class view"    active={view === "columns"}  onClick={() => setView("columns")} />
        </div>
      </div>

      {/* ── CALENDAR VIEW ─────────────────────────────────────── */}
      {view === "calendar" && (
        <div className="flex-1 min-h-0 pt-4">
          <CalendarView
            assignments={items}
            onAdd={createAssignment}
            onUpdate={updateAssignment}
            onDelete={deleteAssignment}
          />
        </div>
      )}

      {/* ── LIST VIEW ─────────────────────────────────────────── */}
      {view === "list" && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4 overflow-hidden">

          {/* Scrollable main column */}
          <div className="lg:col-span-2 min-h-0 overflow-y-auto pb-4 space-y-4">

            {/* Add / Bulk controls */}
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  className="px-3 py-2 rounded bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-gray-200"
                  onClick={() => { setShowAdd((v) => !v); setShowBulk(false); }}
                >
                  add assignment
                </button>
                <button
                  type="button"
                  className="px-3 py-2 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                  onClick={() => { setShowBulk((v) => !v); setShowAdd(false); }}
                >
                  add bulk
                </button>
              </div>

              {showAdd && (
                <form onSubmit={addAssignment} className="mt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="md:col-span-2">
                      <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">title</label>
                      <input className={FIELD_CLS} value={form.title}
                        onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                        placeholder="e.g., hw 3: decision trees" />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">class</label>
                      <select className={FIELD_CLS} value={form.class}
                        onChange={(e) => setForm((p) => ({ ...p, class: e.target.value }))}>
                        {CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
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
                    <div className="md:col-span-2">
                      <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">notes (optional)</label>
                      <input className={FIELD_CLS} value={form.notes}
                        onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                        placeholder="anything else you want to remember" />
                    </div>
                  </div>
                  <div className="mt-3 flex justify-end gap-2">
                    <button type="button" className="px-3 py-2 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                      onClick={() => setShowAdd(false)}>cancel</button>
                    <button type="submit" className="px-4 py-2 rounded bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-gray-200">
                      save</button>
                  </div>
                </form>
              )}

              {showBulk && (
                <form onSubmit={bulkAddAssignments} className="mt-4">
                  <div className="flex items-center gap-2 flex-wrap mb-2">
                    <span className="text-xs text-gray-600 dark:text-gray-300">class</span>
                    <select className="text-sm border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
                      value={bulkClass} onChange={(e) => setBulkClass(e.target.value)}>
                      {CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <span className="text-xs text-gray-600 dark:text-gray-300">length</span>
                    <select className="text-sm border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
                      value={bulkLength} onChange={(e) => setBulkLength(e.target.value)}>
                      {LENGTHS.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                  <textarea
                    className="w-full min-h-[160px] border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                    value={bulkText} onChange={(e) => setBulkText(e.target.value)}
                    placeholder={"paste one assignment per line\nexample:\nread chapter 1\nfinish problem set 2"} />
                  <div className="mt-2 text-xs text-gray-600 dark:text-gray-300">
                    defaults: status=not started, due date blank, notes blank
                  </div>
                  <div className="mt-3 flex justify-end gap-2">
                    <button type="button" className="px-3 py-2 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                      onClick={() => setShowBulk(false)}>cancel</button>
                    <button type="submit" className="px-4 py-2 rounded bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-gray-200">
                      add lines</button>
                  </div>
                </form>
              )}
            </div>

            <ListView upcoming={upcoming} finished={finished} onUpdate={updateAssignment} onDelete={deleteAssignment} />
          </div>

          {/* Frozen sidebar */}
          <div className="min-h-0 overflow-y-auto pb-4">
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3">
              <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">next up by class</div>
              <div className="space-y-2">
                {CLASSES.map((cls) => {
                  const a = nextByClass[cls];
                  return (
                    <div key={cls} className="rounded border border-gray-200 dark:border-gray-700 p-2">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <Pill className={classTone(cls)}>{cls}</Pill>
                        <span className="text-xs text-gray-400 dark:text-gray-500">
                          {a ? a.due_date || "no date" : "—"}
                        </span>
                      </div>
                      {a ? (
                        <>
                          <div className="text-xs font-medium text-gray-900 dark:text-gray-100 leading-snug mb-1 truncate">
                            {a.title}
                          </div>
                          <div className="flex items-center gap-1 flex-wrap mb-1">
                            <Pill className={statusTone(a.status)}>{a.status}</Pill>
                          </div>
                          <div className="flex gap-1">
                            <button type="button"
                              className="text-xs px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                              onClick={() => updateAssignment(a.id, { status: "just started" })}>
                              start
                            </button>
                            <button type="button"
                              className="text-xs px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                              onClick={() => updateAssignment(a.id, { status: "done" })}>
                              done
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="text-xs text-gray-400 dark:text-gray-500">no upcoming</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── COLUMNS VIEW ──────────────────────────────────────── */}
      {view === "columns" && (
        <div className="flex-1 min-h-0 overflow-y-auto pt-3 pb-4">
          {/* Small borderless + at top right */}
          <div className="flex justify-end mb-2">
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="text-lg leading-none text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
              title="add assignment"
            >
              +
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
                      {CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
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
                  <button type="submit" className="px-4 py-2 rounded bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-gray-200">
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
