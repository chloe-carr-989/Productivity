import { useEffect, useMemo, useState } from "react";

const CLASSES = ["AI/ML", "Principles", "Software dev", "Data mining", "Computer org"];
const STATUSES = ["not started", "just started", "almost done", "done"];
const LENGTHS = ["short", "medium", "long"];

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

function classHeaderBorder(cls) {
  const map = {
    "AI/ML": "border-pink-300 dark:border-pink-700",
    Principles: "border-orange-300 dark:border-orange-700",
    "Software dev": "border-teal-300 dark:border-teal-700",
    "Data mining": "border-cyan-300 dark:border-cyan-700",
    "Computer org": "border-lime-300 dark:border-lime-700",
  };
  return map[cls] || "border-gray-200 dark:border-gray-700";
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

function AssignmentCard({ a, onUpdate, onDelete, done = false }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [draftNotes, setDraftNotes] = useState(a.notes || "");

  useEffect(() => {
    setDraftNotes(a.notes || "");
  }, [a.notes]);

  const saveNotes = () => {
    onUpdate(a.id, { notes: (draftNotes || "").trim() });
    setEditingNotes(false);
  };

  if (done) {
    return (
      <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 space-y-2 opacity-35">
        <div className="font-medium text-gray-900 dark:text-gray-100 text-sm leading-snug">
          {a.title || "(untitled)"}
        </div>
        <div className="flex flex-wrap gap-1">
          <Pill className={statusTone(a.status)}>{a.status}</Pill>
          <Pill className={lengthTone(a.length)}>{a.length}</Pill>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 space-y-2">
      <div className="font-medium text-gray-900 dark:text-gray-100 text-sm leading-snug">
        {a.title || "(untitled)"}
      </div>

      <div className="flex flex-wrap gap-1">
        <Pill className={statusTone(a.status)}>{a.status}</Pill>
        <Pill className={lengthTone(a.length)}>{a.length}</Pill>
      </div>

      <div className="text-xs text-gray-500 dark:text-gray-400">
        due: {a.due_date || "no due date"}{a.due_time ? ` at ${a.due_time}` : ""}
      </div>

      {!editingNotes && a.notes ? (
        <div className="text-xs text-gray-500 dark:text-gray-400 whitespace-pre-wrap line-clamp-2">
          {a.notes}
        </div>
      ) : null}

      <div className="flex items-center gap-1.5 flex-wrap pt-1">
        <button
          type="button"
          className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
          onClick={() => onUpdate(a.id, { status: "done" })}
        >
          done
        </button>
        <button
          type="button"
          className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
          onClick={() => setIsEditing((v) => !v)}
        >
          {isEditing ? "close" : "edit"}
        </button>
        <button
          type="button"
          className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
          onClick={() => setEditingNotes((v) => !v)}
        >
          {editingNotes ? "close notes" : a.notes ? "notes" : "+ notes"}
        </button>
      </div>

      {isEditing && (
        <div className="space-y-2 pt-1">
          <input
            type="date"
            className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
            value={(a.due_date || "").slice(0, 10)}
            onChange={(e) => onUpdate(a.id, { due_date: e.target.value })}
          />
          <input
            type="time"
            className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
            value={a.due_time || ""}
            onChange={(e) => onUpdate(a.id, { due_time: e.target.value })}
            placeholder="due time (optional)"
          />
          <select
            className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
            value={a.status}
            onChange={(e) => onUpdate(a.id, { status: e.target.value })}
          >
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select
            className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
            value={a.length}
            onChange={(e) => onUpdate(a.id, { length: e.target.value })}
          >
            {LENGTHS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <button
            type="button"
            className="text-xs px-2 py-1 rounded border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
            onClick={() => onDelete(a.id)}
          >
            delete
          </button>
        </div>
      )}

      {editingNotes && (
        <div className="pt-1">
          <textarea
            className="w-full min-h-[80px] text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            value={draftNotes}
            onChange={(e) => setDraftNotes(e.target.value)}
            placeholder="notes..."
          />
          <div className="flex justify-end gap-1.5 mt-1">
            <button
              type="button"
              className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
              onClick={() => { setDraftNotes(a.notes || ""); setEditingNotes(false); }}
            >
              cancel
            </button>
            <button
              type="button"
              className="text-xs px-2 py-1 rounded bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900"
              onClick={saveNotes}
            >
              save
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ColumnsView({ assignments, onUpdate, onDelete }) {
  const byClass = useMemo(() => {
    const map = {};
    for (const cls of CLASSES) {
      const forClass = (assignments || []).filter((a) => a.class === cls);

      const dated = forClass
        .filter((a) => a.status !== "done" && parseDue(a.due_date) !== null)
        .sort((a, b) => parseDue(a.due_date) - parseDue(b.due_date));

      const undated = forClass
        .filter((a) => a.status !== "done" && parseDue(a.due_date) === null)
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

      const done = forClass
        .filter((a) => a.status === "done")
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        .slice(0, 5);

      map[cls] = { active: [...dated, ...undated], done };
    }
    return map;
  }, [assignments]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-start">
      {CLASSES.map((cls) => {
        const { active, done } = byClass[cls] || { active: [], done: [] };
        return (
          <div key={cls} className="space-y-2">
            <div className={`px-3 py-2 rounded-lg border-b-2 ${classHeaderBorder(cls)} bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700`}>
              <Pill className={classTone(cls)}>{cls}</Pill>
              <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {active.length} remaining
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
  );
}