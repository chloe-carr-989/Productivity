import { useEffect, useMemo, useState } from "react";

const CLASSES = ["AI/ML", "Principles", "Software dev", "Data mining", "Computer org"];
const STATUSES = ["not started", "just started", "almost done", "done"];
const LENGTHS = ["short", "medium", "long"];

function uid() {
  return `${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function parseDue(dueDate) {
  if (!dueDate) return null;
  const t = new Date(`${dueDate}T23:59:59`).getTime();
  return Number.isFinite(t) ? t : null;
}

function formatDue(dueDate) {
  if (!dueDate) return "no due date";
  return dueDate;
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

function AssignmentRow({ a, onUpdate, onDelete }) {
  const [editingNotes, setEditingNotes] = useState(false);
  const [draftNotes, setDraftNotes] = useState(a.notes || "");

  useEffect(() => {
    setDraftNotes(a.notes || "");
  }, [a.notes]);

  const saveNotes = () => {
    const next = (draftNotes || "").trim();
    onUpdate(a.id, { notes: next });
    setEditingNotes(false);
  };

  return (
    <div className="grid grid-cols-[1fr_auto] gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
      {/* left header */}
      <div className="min-w-0">
        <div className="font-semibold text-gray-900 dark:text-gray-100 truncate">
          {a.title || "(untitled)"}
        </div>

        <div className="mt-2 flex items-center gap-2 flex-wrap">
          <Pill className={classTone(a.class)}>{a.class}</Pill>
          <Pill className={statusTone(a.status)}>{a.status}</Pill>
          <Pill className={lengthTone(a.length)}>{a.length}</Pill>

          <span className="text-xs text-gray-500 dark:text-gray-400">
            due: {formatDue(a.dueDate)}
          </span>

          <button
            type="button"
            className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
            onClick={() => setEditingNotes((v) => !v)}
          >
            {editingNotes ? "close notes" : a.notes ? "edit notes" : "add notes"}
          </button>
        </div>
      </div>

      {/* right controls */}
      <div className="flex items-center gap-2 shrink-0 justify-self-end">
        <select
          className="text-sm border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
          value={a.status}
          onChange={(e) => onUpdate(a.id, { status: e.target.value })}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          className="text-sm border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
          value={a.length}
          onChange={(e) => onUpdate(a.id, { length: e.target.value })}
        >
          {LENGTHS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>

        <button
          className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
          onClick={() => onDelete(a.id)}
        >
          delete
        </button>
      </div>

      {/* notes display spans full row width */}
      {!editingNotes && a.notes ? (
        <div className="col-span-2 mt-2 w-full text-sm text-gray-600 dark:text-gray-300 whitespace-pre-wrap">
          {a.notes}
        </div>
      ) : null}

      {/* notes editor spans full row width; buttons aligned to far right */}
      {editingNotes ? (
        <div className="col-span-2 mt-2 w-full">
          <textarea
            className="w-full min-h-[200px] border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 whitespace-pre-wrap"
            value={draftNotes}
            onChange={(e) => setDraftNotes(e.target.value)}
            placeholder="notes..."
            onBlur={saveNotes}
          />

          <div className="mt-2 w-full flex justify-end gap-2">
            <button
              type="button"
              className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
              onClick={() => {
                setDraftNotes(a.notes || "");
                setEditingNotes(false);
              }}
            >
              cancel
            </button>
            <button
              type="button"
              className="text-sm px-3 py-1 rounded bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-gray-200"
              onClick={saveNotes}
            >
              save
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function Assignments() {
  const [items, setItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("assignments") || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [form, setForm] = useState({
    title: "",
    dueDate: "",
    status: "not started",
    class: "AI/ML",
    length: "medium",
    notes: "",
  });

  const [bulkText, setBulkText] = useState("");
  const [bulkClass, setBulkClass] = useState("Principles");
  const [bulkLength, setBulkLength] = useState("medium");

  const [showAdd, setShowAdd] = useState(false);
  const [showBulk, setShowBulk] = useState(false);

  useEffect(() => {
    localStorage.setItem("assignments", JSON.stringify(items));
  }, [items]);

  const sortedAll = useMemo(() => {
    const copy = [...items];
    copy.sort((a, b) => {
      const ad = parseDue(a.dueDate);
      const bd = parseDue(b.dueDate);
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

  const addAssignment = (e) => {
    e.preventDefault();
    const title = form.title.trim();
    if (!title) return;

    const a = {
      id: uid(),
      title,
      dueDate: form.dueDate || "",
      status: form.status,
      class: form.class,
      length: form.length,
      notes: form.notes.trim(),
      createdAt: Date.now(),
    };

    setItems((prev) => [a, ...prev]);
    setForm((prev) => ({ ...prev, title: "", notes: "", dueDate: "" }));
    setShowAdd(false);
  };

  const bulkAddAssignments = (e) => {
    e.preventDefault();

    const lines = bulkText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    if (lines.length === 0) return;

    const now = Date.now();
    const newOnes = lines.map((title, i) => ({
      id: uid(),
      title,
      dueDate: "",
      status: "not started",
      class: bulkClass,
      length: bulkLength,
      notes: "",
      createdAt: now + i,
    }));

    setItems((prev) => [...newOnes, ...prev]);
    setBulkText("");
    setShowBulk(false);
  };

  const updateAssignment = (id, patch) => {
    setItems((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const deleteAssignment = (id) => {
    setItems((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div className="p-6">
      <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
          Assignments
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                className="px-3 py-2 rounded bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-gray-200"
                onClick={() => {
                  setShowAdd((v) => !v);
                  if (!showAdd) setShowBulk(false);
                }}
              >
                add assignment
              </button>

              <button
                type="button"
                className="px-3 py-2 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                onClick={() => {
                  setShowBulk((v) => !v);
                  if (!showBulk) setShowAdd(false);
                }}
              >
                add bulk
              </button>
            </div>

            {showAdd && (
              <form onSubmit={addAssignment} className="mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">
                      title
                    </label>
                    <input
                      className="w-full border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                      value={form.title}
                      onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder="e.g., hw 3: decision trees"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">
                      class
                    </label>
                    <select
                      className="w-full border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-white dark:bg-gray-800"
                      value={form.class}
                      onChange={(e) => setForm((p) => ({ ...p, class: e.target.value }))}
                    >
                      {CLASSES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">
                      due date (optional)
                    </label>
                    <input
                      type="date"
                      className="w-full border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-white dark:bg-gray-800"
                      value={form.dueDate}
                      onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">
                      status
                    </label>
                    <select
                      className="w-full border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-white dark:bg-gray-800"
                      value={form.status}
                      onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">
                      length
                    </label>
                    <select
                      className="w-full border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-white dark:bg-gray-800"
                      value={form.length}
                      onChange={(e) => setForm((p) => ({ ...p, length: e.target.value }))}
                    >
                      {LENGTHS.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">
                      notes (optional)
                    </label>
                    <input
                      className="w-full border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                      value={form.notes}
                      onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                      placeholder="anything else you want to remember"
                    />
                  </div>
                </div>

                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    className="px-3 py-2 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                    onClick={() => setShowAdd(false)}
                  >
                    cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-gray-200"
                  >
                    save
                  </button>
                </div>
              </form>
            )}

            {showBulk && (
              <form onSubmit={bulkAddAssignments} className="mt-4">
                <div className="flex items-center gap-2 flex-wrap mb-2">
                  <span className="text-xs text-gray-600 dark:text-gray-300">class</span>
                  <select
                    className="text-sm border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
                    value={bulkClass}
                    onChange={(e) => setBulkClass(e.target.value)}
                  >
                    {CLASSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <span className="text-xs text-gray-600 dark:text-gray-300">length</span>
                  <select
                    className="text-sm border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
                    value={bulkLength}
                    onChange={(e) => setBulkLength(e.target.value)}
                  >
                    {LENGTHS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>

                <textarea
                  className="w-full min-h-[160px] border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={"paste one assignment per line\nexample:\nread chapter 1\nfinish problem set 2"}
                />

                <div className="mt-2 text-xs text-gray-600 dark:text-gray-300">
                  defaults: status=not started, due date blank, notes blank
                </div>

                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    className="px-3 py-2 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                    onClick={() => setShowBulk(false)}
                  >
                    cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-gray-200"
                  >
                    add lines
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600 dark:text-gray-300">
              upcoming
            </div>
            <button
              className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
              onClick={() => setItems([])}
            >
              clear all
            </button>
          </div>

          <div className="space-y-3">
            {upcoming.length === 0 ? (
              <div className="text-sm text-gray-600 dark:text-gray-300">
                no upcoming assignments
              </div>
            ) : (
              <div className="space-y-3">
                {upcoming.map((a) => (
                  <AssignmentRow
                    key={a.id}
                    a={a}
                    onUpdate={updateAssignment}
                    onDelete={deleteAssignment}
                  />
                ))}
              </div>
            )}

            <div className="pt-4">
              <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">
                finished
              </div>

              {finished.length === 0 ? (
                <div className="text-sm text-gray-600 dark:text-gray-300">
                  no finished assignments
                </div>
              ) : (
                <div className="space-y-3">
                  {finished.map((a) => (
                    <AssignmentRow
                      key={a.id}
                      a={a}
                      onUpdate={updateAssignment}
                      onDelete={deleteAssignment}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4">
            <div className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
              next up by class
            </div>

            <div className="space-y-3">
              {CLASSES.map((cls) => {
                const a = nextByClass[cls];
                return (
                  <div
                    key={cls}
                    className="rounded-lg border border-gray-200 dark:border-gray-700 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Pill className={classTone(cls)}>{cls}</Pill>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {a ? `due: ${formatDue(a.dueDate)}` : "none"}
                      </span>
                    </div>

                    <div className="mt-2">
                      {a ? (
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className="font-medium text-gray-900 dark:text-gray-100">
                            {a.title}
                          </div>
                          <Pill className={statusTone(a.status)}>{a.status}</Pill>
                          <Pill className={lengthTone(a.length)}>{a.length}</Pill>
                        </div>
                      ) : (
                        <div className="text-sm text-gray-600 dark:text-gray-300">
                          no upcoming assignment
                        </div>
                      )}
                    </div>

                    {a ? (
                      <div className="mt-2 flex gap-2">
                        <button
                          className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                          onClick={() => updateAssignment(a.id, { status: "just started" })}
                        >
                          start
                        </button>
                        <button
                          className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                          onClick={() => updateAssignment(a.id, { status: "done" })}
                        >
                          mark done
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-xs text-gray-500 dark:text-gray-400">
            sorting rule: earliest due date wins; items without due dates are listed after dated items.
          </div>
        </div>
      </div>
    </div>
  );
}
