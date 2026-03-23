import { useEffect, useMemo, useState } from "react";

const CLASSES = ["AI/ML", "Principles", "Computer org", "Software dev", "Data mining"];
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
    "Data mining": "bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-200",
    "Computer org": "bg-lime-100 text-lime-800 dark:bg-lime-900/30 dark:text-lime-200",
  };
  return tones[cls] || "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
}

function classHeaderBorder(cls) {
  const map = {
    "AI/ML": "border-pink-300 dark:border-pink-700",
    Principles: "border-orange-300 dark:border-orange-700",
    "Software dev": "border-teal-300 dark:border-teal-700",
    "Data mining": "border-violet-300 dark:border-violet-700",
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

function SubtaskItem({ subtask, onToggle, onDelete, editing }) {
  return (
    <div className="flex items-center gap-1.5 group min-w-0">
      <input
        type="checkbox"
        checked={subtask.done}
        onChange={onToggle}
        className="w-3 h-3 flex-shrink-0 accent-gray-600 dark:accent-gray-400 cursor-pointer"
      />
      <span className={`text-xs flex-1 min-w-0 ${subtask.done ? "line-through text-gray-400 dark:text-gray-600" : "text-gray-700 dark:text-gray-300"}`}>
        {subtask.text}
      </span>
      {editing && (
        <button type="button" onClick={onDelete}
          className="text-gray-400 dark:text-gray-600 hover:text-red-400 dark:hover:text-red-400 text-xs flex-shrink-0 opacity-0 group-hover:opacity-100 leading-none">
          ×
        </button>
      )}
    </div>
  );
}

function SubtaskList({ subtasks, onUpdate, assignmentId, editing }) {
  const [newText, setNewText] = useState("");

  const ordered = useMemo(() => [
    ...(subtasks || []).filter((s) => !s.done),
    ...(subtasks || []).filter((s) => s.done),
  ], [subtasks]);

  const toggle = (id) => {
    const updated = (subtasks || []).map((s) => s.id === id ? { ...s, done: !s.done } : s);
    onUpdate(assignmentId, { subtasks: updated });
  };

  const remove = (id) => {
    const updated = (subtasks || []).filter((s) => s.id !== id);
    onUpdate(assignmentId, { subtasks: updated });
  };

  const add = () => {
    const text = newText.trim();
    if (!text) return;
    const updated = [...(subtasks || []), { id: String(Date.now()), text, done: false }];
    onUpdate(assignmentId, { subtasks: updated });
    setNewText("");
  };

  if (ordered.length === 0 && !editing) return null;

  return (
    <div className="space-y-1 pt-1.5 mt-1 border-t border-gray-100 dark:border-gray-800">
      {ordered.map((s) => (
        <SubtaskItem key={s.id} subtask={s} onToggle={() => toggle(s.id)} onDelete={() => remove(s.id)} editing={editing} />
      ))}
      {editing && (
        <div className="flex gap-1 pt-0.5">
          <input
            className="flex-1 text-xs border border-gray-200 dark:border-gray-700 rounded px-1.5 py-0.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
            placeholder="add subtask..."
          />
          <button type="button" onClick={add}
            className="text-xs px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800">
            +
          </button>
        </div>
      )}
    </div>
  );
}

function AssignmentCard({ a, onUpdate, onDelete, done = false }) {
  const [isEditing, setIsEditing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [draftNotes, setDraftNotes] = useState(a.notes || "");

  useEffect(() => {
    if (!isEditing) setDraftNotes(a.notes || "");
  }, [a.notes, isEditing]);

  const handleClose = () => {
    onUpdate(a.id, { notes: draftNotes.trim() });
    setIsEditing(false);
  };

  const fmtTime = (t) => t ? new Date(`1970-01-01T${t}`).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : null;

  if (done && !expanded) {
    return (
      <div
        className="p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 space-y-2 opacity-35 cursor-pointer hover:opacity-50 transition-opacity"
        onClick={() => setExpanded(true)}
      >
        <div className="font-medium text-gray-900 dark:text-gray-100 text-sm leading-snug">{a.title || "(untitled)"}</div>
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
          <div className="font-medium text-gray-900 dark:text-gray-100 text-sm leading-snug">{a.title || "(untitled)"}</div>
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
            onClick={() => isEditing ? handleClose() : setIsEditing(true)}>
            {isEditing ? "save" : "edit"}
          </button>
        </div>
        {isEditing && (
          <div className="space-y-2 pt-1">
            <input type="date" className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
              value={(a.due_date || "").slice(0, 10)} onChange={(e) => onUpdate(a.id, { due_date: e.target.value })} />
            <input type="time" className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
              value={a.due_time || ""} onChange={(e) => onUpdate(a.id, { due_time: e.target.value })} />
            <select className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
              value={a.status} onChange={(e) => onUpdate(a.id, { status: e.target.value })}>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
              value={a.length} onChange={(e) => onUpdate(a.id, { length: e.target.value })}>
              {LENGTHS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
            <textarea className="w-full min-h-[64px] text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              value={draftNotes} onChange={(e) => setDraftNotes(e.target.value)} placeholder="notes..." />
            <button type="button" className="text-xs px-2 py-1 rounded border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
              onClick={() => onDelete(a.id)}>delete</button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 space-y-2">
      <div className="font-medium text-gray-900 dark:text-gray-100 text-sm leading-snug">{a.title || "(untitled)"}</div>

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

      <SubtaskList subtasks={a.subtasks} onUpdate={onUpdate} assignmentId={a.id} editing={isEditing} />

      <div className="flex items-center gap-1.5 flex-wrap pt-1">
        <button type="button"
          className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
          onClick={() => onUpdate(a.id, { status: "done" })}>
          done
        </button>
        <button type="button"
          className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
          onClick={() => isEditing ? handleClose() : setIsEditing(true)}>
          {isEditing ? "save" : "edit"}
        </button>
      </div>

      {isEditing && (
        <div className="space-y-2 pt-1">
          <input type="date" className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
            value={(a.due_date || "").slice(0, 10)} onChange={(e) => onUpdate(a.id, { due_date: e.target.value })} />
          <input type="time" className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
            value={a.due_time || ""} onChange={(e) => onUpdate(a.id, { due_time: e.target.value })} />
          <select className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
            value={a.status} onChange={(e) => onUpdate(a.id, { status: e.target.value })}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
            value={a.length} onChange={(e) => onUpdate(a.id, { length: e.target.value })}>
            {LENGTHS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <textarea className="w-full min-h-[64px] text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            value={draftNotes} onChange={(e) => setDraftNotes(e.target.value)} placeholder="notes..." />
          <button type="button" className="text-xs px-2 py-1 rounded border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
            onClick={() => onDelete(a.id)}>delete</button>
        </div>
      )}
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
    <div className="relative">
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

    <div className="fixed bottom-6 right-8">
      <MiniCalendar />
    </div>
    </div>
  );
}