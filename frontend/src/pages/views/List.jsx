import { useEffect, useState } from "react";
import { classTone } from "../classes";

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

const STATUSES = ["not started", "just started", "almost done", "done"];
const LENGTHS = ["short", "medium", "long"];
const INPUT = "text-sm border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100";

function AssignmentRow({ a, onUpdate, onDelete, faded = false }) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftNotes, setDraftNotes] = useState(a.notes || "");

  useEffect(() => {
    if (!isEditing) setDraftNotes(a.notes || "");
  }, [a.notes, isEditing]);

  const handleSave = () => {
    onUpdate(a.id, { notes: draftNotes.trim() });
    setIsEditing(false);
  };

  return (
    <div className={`grid grid-cols-[1fr_auto] gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 transition-opacity ${faded ? "opacity-50" : ""}`}>
      <div className="min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          {a.starred ? <StarIcon className="w-4 h-4 text-white flex-shrink-0" /> : null}
          <div className="font-semibold text-gray-900 dark:text-gray-100 truncate">
            {a.title || "(untitled)"}
          </div>
        </div>
        <div className="mt-2 flex items-center gap-2 flex-wrap">
          <Pill className={classTone(a.class)}>{a.class}</Pill>
          <Pill className={statusTone(a.status)}>{a.status}</Pill>
          <Pill className={lengthTone(a.length)}>{a.length}</Pill>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            due: {a.due_date || "no due date"}{a.due_time ? ` · ${a.due_time}` : ""}
          </span>
        </div>
        {!isEditing && a.notes && (
          <div className="mt-2 text-sm text-gray-600 dark:text-gray-300 whitespace-pre-wrap">
            {a.notes}
          </div>
        )}
      </div>

      <div className="flex items-start gap-2 shrink-0 justify-self-end pt-0.5">
        {a.status !== "done" && (
          <button
            type="button"
            className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
            onClick={() => onUpdate(a.id, { status: "done" })}
          >
            mark done
          </button>
        )}
        <button
          type="button"
          className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
          onClick={() => setIsEditing((v) => !v)}
        >
          {isEditing ? "close" : "edit"}
        </button>
      </div>

      {isEditing && (
        <div className="col-span-2 space-y-2">
          <div className="flex flex-wrap gap-2">
            <input type="date" className={INPUT}
              value={(a.due_date || "").slice(0, 10)}
              onChange={(e) => onUpdate(a.id, { due_date: e.target.value })} />
            <input type="time" className={INPUT}
              value={a.due_time || ""}
              onChange={(e) => onUpdate(a.id, { due_time: e.target.value })} />
            <select className={INPUT} value={a.status}
              onChange={(e) => onUpdate(a.id, { status: e.target.value })}>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className={INPUT} value={a.length}
              onChange={(e) => onUpdate(a.id, { length: e.target.value })}>
              {LENGTHS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <textarea
            className="w-full min-h-[80px] text-sm border border-gray-200 dark:border-gray-700 rounded px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            value={draftNotes}
            onChange={(e) => setDraftNotes(e.target.value)}
            placeholder="notes..."
          />
          <div className="flex justify-between">
            <button type="button"
              className="text-sm px-2 py-1 rounded border border-red-200 dark:border-red-800 text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
              onClick={() => onDelete(a.id)}>
              delete
            </button>
            <div className="flex gap-2">
              <button type="button" className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                onClick={() => setIsEditing(false)}>
                cancel
              </button>
              <button type="button" className="text-sm px-3 py-1 rounded bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-800 dark:text-gray-100"
                onClick={handleSave}>
                save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const SECTION_HDR = "sticky top-0 z-10 bg-gray-50 dark:bg-gray-900 py-1 text-sm font-medium text-gray-600 dark:text-gray-300";

export default function ListView({ upcoming, finished, onUpdate, onDelete }) {
  return (
    <div className="space-y-3">
      <div className={SECTION_HDR}>upcoming</div>
      {upcoming.length === 0 ? (
        <div className="text-sm text-gray-500 dark:text-gray-400">no upcoming assignments</div>
      ) : (
        <div className="space-y-3">
          {upcoming.map((a) => (
            <AssignmentRow key={a.id} a={a} onUpdate={onUpdate} onDelete={onDelete} />
          ))}
        </div>
      )}

      <div className={SECTION_HDR}>finished</div>
      {finished.length === 0 ? (
        <div className="text-sm text-gray-500 dark:text-gray-400">no finished assignments</div>
      ) : (
        <div className="space-y-3">
          {finished.map((a) => (
            <AssignmentRow key={a.id} a={a} onUpdate={onUpdate} onDelete={onDelete} faded />
          ))}
        </div>
      )}
    </div>
  );
}
