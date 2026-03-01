import { useEffect, useState } from "react";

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

const STATUSES = ["not started", "just started", "almost done", "done"];
const LENGTHS = ["short", "medium", "long"];

function AssignmentRow({ a, onUpdate, onDelete }) {
  const [editingNotes, setEditingNotes] = useState(false);
  const [draftNotes, setDraftNotes] = useState(a.notes || "");
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    setDraftNotes(a.notes || "");
  }, [a.notes]);

  const saveNotes = () => {
    onUpdate(a.id, { notes: (draftNotes || "").trim() });
    setEditingNotes(false);
  };

  return (
    <div className="grid grid-cols-[1fr_auto] gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
      <div className="min-w-0">
        <div className="font-semibold text-gray-900 dark:text-gray-100 truncate">
          {a.title || "(untitled)"}
        </div>
        <div className="mt-2 flex items-center gap-2 flex-wrap">
          <Pill className={classTone(a.class)}>{a.class}</Pill>
          <Pill className={statusTone(a.status)}>{a.status}</Pill>
          <Pill className={lengthTone(a.length)}>{a.length}</Pill>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            due: {a.due_date || "no due date"}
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

      <div className="flex items-center gap-2 shrink-0 justify-self-end">
        <button
          type="button"
          className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
          onClick={() => onUpdate(a.id, { status: "done" })}
        >
          mark done
        </button>
        <button
          type="button"
          className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
          onClick={() => setIsEditing((v) => !v)}
        >
          {isEditing ? "close" : "edit"}
        </button>
        {isEditing && (
          <>
            <input
              type="date"
              className="text-sm border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
              value={(a.due_date || "").slice(0, 10)}
              onChange={(e) => onUpdate(a.id, { due_date: e.target.value })}
            />
            <select
              className="text-sm border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
              value={a.status}
              onChange={(e) => onUpdate(a.id, { status: e.target.value })}
            >
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select
              className="text-sm border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
              value={a.length}
              onChange={(e) => onUpdate(a.id, { length: e.target.value })}
            >
              {LENGTHS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
            <button
              type="button"
              className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
              onClick={() => onDelete(a.id)}
            >
              delete
            </button>
          </>
        )}
      </div>

      {!editingNotes && a.notes ? (
        <div className="col-span-2 mt-2 w-full text-sm text-gray-600 dark:text-gray-300 whitespace-pre-wrap">
          {a.notes}
        </div>
      ) : null}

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
              onClick={() => { setDraftNotes(a.notes || ""); setEditingNotes(false); }}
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

export default function ListView({ upcoming, finished, onUpdate, onDelete }) {
  return (
    <div className="space-y-3">
      <div className="text-sm text-gray-600 dark:text-gray-300">upcoming</div>
      {upcoming.length === 0 ? (
        <div className="text-sm text-gray-600 dark:text-gray-300">no upcoming assignments</div>
      ) : (
        <div className="space-y-3">
          {upcoming.map((a) => (
            <AssignmentRow key={a.id} a={a} onUpdate={onUpdate} onDelete={onDelete} />
          ))}
        </div>
      )}

      <div className="pt-4">
        <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">finished</div>
        {finished.length === 0 ? (
          <div className="text-sm text-gray-600 dark:text-gray-300">no finished assignments</div>
        ) : (
          <div className="space-y-3">
            {finished.map((a) => (
              <AssignmentRow key={a.id} a={a} onUpdate={onUpdate} onDelete={onDelete} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
