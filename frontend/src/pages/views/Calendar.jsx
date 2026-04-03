import { useEffect, useMemo, useRef, useState } from "react";

const CLASSES = ["AI/ML", "Principles", "Computer org", "Software dev", "Data mining"];
const STATUSES = ["not started", "just started", "almost done", "done"];
const LENGTHS = ["short", "medium", "long"];

const CLASS_COLORS = {
  "AI/ML":        { dot: "bg-pink-500",   border: "border-pink-400 dark:border-pink-600",   label: "text-pink-700 dark:text-pink-300",   bgStrong: "bg-pink-200 dark:bg-pink-900/70",   bgFaint: "bg-pink-200/30 dark:bg-pink-900/30" },
  "Principles":   { dot: "bg-orange-500", border: "border-orange-400 dark:border-orange-600", label: "text-orange-700 dark:text-orange-300", bgStrong: "bg-orange-200 dark:bg-orange-900/70", bgFaint: "bg-orange-200/30 dark:bg-orange-900/30" },
  "Software dev": { dot: "bg-teal-500",   border: "border-teal-400 dark:border-teal-600",   label: "text-teal-700 dark:text-teal-300",   bgStrong: "bg-teal-200 dark:bg-teal-900/70",   bgFaint: "bg-teal-200/30 dark:bg-teal-900/30" },
  "Data mining":  { dot: "bg-violet-500", border: "border-violet-400 dark:border-violet-600", label: "text-violet-700 dark:text-violet-300", bgStrong: "bg-violet-200 dark:bg-violet-900/70", bgFaint: "bg-violet-200/30 dark:bg-violet-900/30" },
  "Computer org": { dot: "bg-lime-500",   border: "border-lime-400 dark:border-lime-600",   label: "text-lime-700 dark:text-lime-300",   bgStrong: "bg-lime-200 dark:bg-lime-900/70",   bgFaint: "bg-lime-200/30 dark:bg-lime-900/30" },
};

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function isoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function normalizeDue(a) {
  const s = a.dueDate || a.due_date || "";
  if (!s) return null;
  const t = new Date(`${String(s).slice(0, 10)}T00:00:00`).getTime();
  return Number.isFinite(t) ? t : null;
}

// 28 days: 1 week before the week containing the 1st of the month, then 3 more weeks
function getMonthGrid(viewDate) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const start = new Date(firstOfMonth);
  start.setDate(firstOfMonth.getDate() - firstOfMonth.getDay() - 7);
  const days = [];
  const cur = new Date(start);
  for (let i = 0; i < 28; i++) {
    days.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return days;
}

// "14:30" → "2:30pm", "09:00" → "9am"
function fmtTime(t) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const ampm = h >= 12 ? "pm" : "am";
  const h12 = h % 12 || 12;
  return m === 0 ? `${h12}${ampm}` : `${h12}:${String(m).padStart(2, "0")}${ampm}`;
}

const INPUT_CLS =
  "w-full text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600";

const BTN_ICON =
  "w-6 h-6 flex items-center justify-center rounded ring-1 ring-gray-300 dark:ring-gray-600 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:ring-gray-500 dark:hover:ring-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-base leading-none";

function PanelHeader({ title, onClose }) {
  return (
    <div className="px-3 py-1.5 flex-shrink-0">
      <div className="flex items-center justify-between pb-1.5 border-b border-gray-100 dark:border-gray-800 gap-1">
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide flex-1">
          {title}
        </span>
        {onClose && (
          <button type="button" onClick={onClose} className={BTN_ICON + " text-sm"} title="close"><span className="-translate-y-px inline-block">×</span></button>
        )}
      </div>
    </div>
  );
}

function PlaceholderPanel() {
  return (
    <div className="flex-1 flex items-center justify-center">
      <p className="text-xs text-gray-400 dark:text-gray-500 text-center px-4 leading-relaxed">
        click an event<br />to see details
      </p>
    </div>
  );
}

function AddPanel({ onAdd, onClose }) {
  const [form, setForm] = useState({
    title: "", class: "AI/ML", status: "not started", length: "medium",
    due_date: "", due_time: "", notes: "",
  });

  const set = (key) => (e) => setForm((p) => ({ ...p, [key]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    onAdd({ ...form, title: form.title.trim() });
    onClose();
  };

  return (
    <>
      <PanelHeader title="new assignment" onClose={onClose} />
      <form onSubmit={handleSubmit} className="p-3 flex flex-col gap-2 flex-1 overflow-y-auto">
        <input className={INPUT_CLS} placeholder="title" value={form.title} onChange={set("title")} autoFocus />
        <select className={INPUT_CLS} value={form.class} onChange={set("class")}>
          {CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input type="date" className={INPUT_CLS} value={form.due_date} onChange={set("due_date")} />
        <input type="time" className={INPUT_CLS} value={form.due_time} onChange={set("due_time")} />
        <select className={INPUT_CLS} value={form.status} onChange={set("status")}>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className={INPUT_CLS} value={form.length} onChange={set("length")}>
          {LENGTHS.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        <input className={INPUT_CLS} placeholder="notes (optional)" value={form.notes} onChange={set("notes")} />
        <div className="flex justify-end gap-1.5 mt-auto pt-2">
          <button type="button" onClick={onClose}
            className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400">
            cancel
          </button>
          <button type="submit"
            className="text-xs px-2 py-1 rounded bg-gray-800 dark:bg-gray-800 text-white dark:text-gray-100 hover:bg-gray-700 dark:hover:bg-gray-700">
            add
          </button>
        </div>
      </form>
    </>
  );
}

function DetailPanel({ a, onUpdate, onDelete, onClose }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ ...a });

  useEffect(() => {
    if (!editing) setDraft({ ...a });
  }, [a, editing]);

  const colors = CLASS_COLORS[a.class] || { dot: "bg-gray-500", label: "text-gray-600 dark:text-gray-400" };
  const set = (key) => (e) => setDraft((p) => ({ ...p, [key]: e.target.value }));

  const handleSave = () => { onUpdate(a.id, draft); setEditing(false); };
  const handleDelete = () => { onDelete(a.id); onClose(); };

  return (
    <>
      <PanelHeader title="details" />

      {editing ? (
        <div className="p-3 flex flex-col gap-2 flex-1 overflow-y-auto">
          <input className={INPUT_CLS} value={draft.title} onChange={set("title")} placeholder="title" autoFocus />
          <select className={INPUT_CLS} value={draft.class} onChange={set("class")}>
            {CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input type="date" className={INPUT_CLS} value={(draft.due_date || "").slice(0, 10)} onChange={set("due_date")} />
          <input type="time" className={INPUT_CLS} value={draft.due_time || ""} onChange={set("due_time")} />
          <select className={INPUT_CLS} value={draft.status} onChange={set("status")}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className={INPUT_CLS} value={draft.length} onChange={set("length")}>
            {LENGTHS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <input className={INPUT_CLS} placeholder="notes (optional)" value={draft.notes || ""} onChange={set("notes")} />
          <div className="flex justify-between gap-1.5 mt-auto pt-2">
            <button type="button" onClick={handleDelete}
              className="text-xs px-2 py-1 rounded border border-red-200 dark:border-red-800 text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20">
              delete
            </button>
            <button type="button" onClick={handleSave}
              className="text-xs px-2 py-1 rounded bg-gray-800 dark:bg-gray-800 text-white dark:text-gray-100 hover:bg-gray-700 dark:hover:bg-gray-700">
              save
            </button>
          </div>
        </div>
      ) : (
        <div className="p-3 space-y-3 flex-1 overflow-y-auto">
          <div className="flex items-center gap-1.5">
            <span className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${colors.dot}`} />
            <span className={`text-sm font-medium ${colors.label} flex-1 min-w-0`}>{a.class}</span>
            <button type="button" onClick={onClose} className={BTN_ICON + " text-sm flex-shrink-0"} title="close"><span className="-translate-y-px inline-block">×</span></button>
          </div>
          <div className="flex items-start gap-1.5">
            <div className="text-sm font-medium text-gray-900 dark:text-gray-100 leading-snug flex-1 min-w-0">
              {a.title || "(untitled)"}
            </div>
            <button type="button" onClick={() => onUpdate(a.id, { ...a, status: a.status === "done" ? "not started" : "done" })}
              className={`text-xs px-1.5 py-0.5 rounded border transition-colors flex-shrink-0 ${a.status === "done" ? "border-green-400 dark:border-green-600 text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20" : "border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"}`}>
              done
            </button>
            <button type="button" onClick={() => setEditing(true)}
              className="text-xs px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0">
              edit
            </button>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400 dark:text-gray-500">due</span>
              <span className="text-sm text-gray-700 dark:text-gray-300">{a.due_date || "—"}</span>
            </div>
            {a.due_time && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-400 dark:text-gray-500">time</span>
                <span className="text-sm text-gray-700 dark:text-gray-300">{fmtTime(a.due_time)}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400 dark:text-gray-500">status</span>
              <span className="text-sm text-gray-700 dark:text-gray-300">{a.status}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400 dark:text-gray-500">length</span>
              <span className="text-sm text-gray-700 dark:text-gray-300">{a.length}</span>
            </div>
          </div>
          {a.notes ? (
            <div>
              <div className="text-sm text-gray-400 dark:text-gray-500 mb-1">notes</div>
              <div className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap leading-relaxed">{a.notes}</div>
            </div>
          ) : null}
        </div>
      )}
    </>
  );
}

export default function CalendarView({ assignments, onAdd, onUpdate, onDelete }) {
  const today = new Date();
  const [selectedId, setSelectedId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [viewDate, setViewDate] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  // Drag state — only the selected assignment can be dragged
  const dragRef = useRef(null); // { assignment, startX, startY, started }
  const dropTargetRef = useRef(null);
  const justDraggedRef = useRef(false);
  const [dragAssignmentId, setDragAssignmentId] = useState(null);
  const [dropTarget, setDropTarget] = useState(null); // ISO date string of hovered cell

  useEffect(() => {
    const handleMouseMove = (e) => {
      const d = dragRef.current;
      if (!d) return;
      if (!d.started) {
        if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 5) {
          d.started = true;
          setDragAssignmentId(d.assignment.id);
        } else return;
      }
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const cell = el?.closest("[data-day]");
      const newTarget = cell?.dataset.day ?? null;
      dropTargetRef.current = newTarget;
      setDropTarget(newTarget);
    };

    const handleMouseUp = () => {
      const d = dragRef.current;
      if (!d) return;
      if (d.started) {
        justDraggedRef.current = true;
        const target = dropTargetRef.current;
        if (target && target !== (d.assignment.due_date || "").slice(0, 10)) {
          onUpdate(d.assignment.id, { due_date: target });
        }
      }
      dragRef.current = null;
      dropTargetRef.current = null;
      setDragAssignmentId(null);
      setDropTarget(null);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [onUpdate]);

  const openAdd = () => { setAdding(true); setSelectedId(null); };
  const closePanel = () => { setAdding(false); setSelectedId(null); };

  const selectEvent = (a) => {
    if (selectedId === a.id) { setSelectedId(null); return; }
    setSelectedId(a.id);
    setAdding(false);
  };

  const prevMonth = () => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const nextMonth = () => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));

  const days = useMemo(() => getMonthGrid(viewDate), [viewDate]);

  const byDay = useMemo(() => {
    const map = new Map();
    for (const d of days) map.set(isoDate(d), []);
    for (const a of (assignments || [])) {
      if (!a) continue;
      const t = normalizeDue(a);
      if (t === null) continue;
      const key = isoDate(new Date(t));
      if (map.has(key)) map.get(key).push(a);
    }
    return map;
  }, [assignments, days]);

  const selectedAssignment = useMemo(
    () => (selectedId != null ? (assignments || []).find((a) => a.id === selectedId) ?? null : null),
    [selectedId, assignments]
  );

  // The assignment being dragged (for rendering the ghost preview in target cell)
  const draggedAssignment = useMemo(
    () => (dragAssignmentId != null ? (assignments || []).find((a) => a.id === dragAssignmentId) ?? null : null),
    [dragAssignmentId, assignments]
  );

  const todayStr = isoDate(today);
  const viewMonth = viewDate.getMonth();
  const numRows = days.length / 7;

  const showMonthLabel = days.map((d, i) =>
    i === 0 || d.getMonth() !== days[i - 1].getMonth()
  );

  return (
    <div className="rounded-t-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 overflow-hidden flex h-full">

      {/* Calendar column */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">

        {/* Header with month nav */}
        <div className="flex items-center px-3 py-1.5 border-b border-gray-100 dark:border-gray-800">
          <span className="flex-1 text-sm font-medium text-gray-500 dark:text-gray-400 select-none">
            {MONTH_NAMES[viewDate.getMonth()]} {viewDate.getFullYear()}
          </span>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-0.5">
              <button type="button" onClick={prevMonth} className={BTN_ICON} title="previous month">‹</button>
              <button type="button" onClick={nextMonth} className={BTN_ICON} title="next month">›</button>
            </div>
            {onAdd && (
              <button type="button" onClick={openAdd} className={BTN_ICON} title="add assignment">+</button>
            )}
          </div>
        </div>

        {/* Day-of-week labels */}
        <div className="grid grid-cols-7 border-b border-gray-100 dark:border-gray-800">
          {DAY_LABELS.map((d) => (
            <div key={d} className="py-1 text-center text-[11px] font-medium text-gray-400 dark:text-gray-600 uppercase tracking-wide">
              {d}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 flex-1" style={{ gridTemplateRows: `repeat(${numRows}, 1fr)` }}>
          {days.map((d, i) => {
            const key = isoDate(d);
            const list = byDay.get(key) || [];
            const isToday = key === todayStr;
            const isOtherMonth = d.getMonth() !== viewMonth;
            const col = i % 7;
            const row = Math.floor(i / 7);
            const isLastRow = row === numRows - 1;
            const isLastCol = col === 6;
            const isDropTarget = dropTarget === key;

            const visible = list.slice(0, 4);
            const overflow = list.length - visible.length;

            // Ghost preview: show dragged assignment faded in the target cell (if different from its current cell)
            const showGhost = isDropTarget && draggedAssignment &&
              (draggedAssignment.due_date || "").slice(0, 10) !== key;
            const ghostColors = draggedAssignment
              ? (CLASS_COLORS[draggedAssignment.class] || { dot: "bg-gray-500", border: "border-gray-400 dark:border-gray-600", label: "text-gray-600 dark:text-gray-400", bgStrong: "bg-gray-200 dark:bg-gray-800/70" })
              : null;

            return (
              <div
                key={key}
                data-day={key}
                className={[
                  "p-1.5 overflow-hidden transition-colors",
                  !isLastRow ? "border-b border-gray-100 dark:border-gray-800" : "",
                  !isLastCol ? "border-r border-gray-100 dark:border-gray-800" : "",
                  isDropTarget ? "bg-blue-50 dark:bg-blue-900/20" : "",
                ].join(" ")}
              >
                <div className="mb-1 flex flex-col items-start">
                  <span className={`text-[9px] font-medium uppercase tracking-wider leading-none mb-0.5 ${showMonthLabel[i] ? (isOtherMonth ? "text-gray-300 dark:text-gray-700" : "text-gray-400 dark:text-gray-500") : "invisible"}`}>
                    {MONTH_NAMES[d.getMonth()].slice(0, 3)}
                  </span>
                  <span className={[
                    "inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] leading-[0]",
                    isToday
                      ? "ring-1 ring-gray-500 dark:ring-gray-300 text-gray-900 dark:text-gray-100 font-semibold"
                      : isOtherMonth
                      ? "text-gray-300 dark:text-gray-700"
                      : "text-gray-600 dark:text-gray-400",
                  ].join(" ")}>
                    {d.getDate()}
                  </span>
                </div>

                <div className="flex flex-col gap-0.5">
                  {visible.map((a) => {
                    const colors = CLASS_COLORS[a.class] || {
                      dot: "bg-gray-500",
                      border: "border-gray-400 dark:border-gray-600",
                      label: "text-gray-600 dark:text-gray-400",
                      bgStrong: "bg-gray-200 dark:bg-gray-800/70",
                      bgFaint: "bg-gray-100/40 dark:bg-gray-800/10",
                    };
                    const isSelected = selectedId === a.id;
                    const isDone = a.status === "done";
                    const isShort = a.length === "short";
                    const isMedium = a.length === "medium";
                    const isBeingDragged = dragAssignmentId === a.id;

                    const chipBg = isDone || a.status === "almost done"
                      ? "bg-transparent dark:bg-transparent"
                      : a.status === "not started"
                        ? colors.bgStrong
                        : colors.bgFaint;

                    const chipStyle = isShort && !(isSelected && !isDone)
                      ? { borderStyle: "dotted", borderWidth: "3px" }
                      : undefined;

                    return (
                      <button
                        key={a.id || `${a.title}_${key}`}
                        type="button"
                        onMouseDown={(e) => {
                          if (e.button !== 0) return;
                          if (selectedId !== a.id) return; // only drag the selected assignment
                          dragRef.current = { assignment: a, startX: e.clientX, startY: e.clientY, started: false };
                        }}
                        onClick={() => {
                          if (justDraggedRef.current) { justDraggedRef.current = false; return; }
                          selectEvent(a);
                        }}
                        style={chipStyle}
                        className={[
                          "w-full text-left border-2 rounded px-1 py-0.5 transition-colors",
                          isSelected ? "cursor-grab active:cursor-grabbing" : "",
                          isSelected && !isDone ? "border-white dark:border-white" : colors.border,
                          !isShort ? (isMedium ? "border-dashed" : "") : "",
                          chipBg,
                          isDone ? "opacity-30" : "",
                          isBeingDragged ? "opacity-30" : "",
                        ].join(" ")}
                        title={`${a.title || "(untitled)"} · ${a.class} · ${a.length}`}
                      >
                        <div className="flex items-center gap-1">
                          <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${colors.dot}`} />
                          <span className={`text-[11px] leading-none ${colors.label} truncate flex-1`}>
                            {a.title || "(untitled)"}
                          </span>
                          {a.due_time && (
                            <span className={`text-[10px] leading-none ${colors.label} opacity-60 flex-shrink-0`}>
                              {fmtTime(a.due_time)}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                  {overflow > 0 && (
                    <div className="text-[10px] text-gray-400 dark:text-gray-600 px-0.5">+{overflow} more</div>
                  )}
                  {/* Ghost preview in target cell */}
                  {showGhost && (
                    <div
                      className={[
                        "w-full border-2 rounded px-1 py-0.5 pointer-events-none opacity-50",
                        ghostColors.border,
                        ghostColors.bgStrong,
                        draggedAssignment.length === "medium" ? "border-dashed" : "",
                      ].join(" ")}
                      style={draggedAssignment.length === "short" ? { borderStyle: "dotted", borderWidth: "3px" } : undefined}
                    >
                      <div className="flex items-center gap-1">
                        <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${ghostColors.dot}`} />
                        <span className={`text-[11px] leading-none ${ghostColors.label} truncate flex-1`}>
                          {draggedAssignment.title || "(untitled)"}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

      </div>

      {/* Right panel — always visible */}
      <div className="w-52 flex-shrink-0 border-l border-gray-100 dark:border-gray-800 flex flex-col">

        {/* Legend */}
        <div className="px-3 py-2.5 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          <div className="flex items-center justify-between pb-1.5 mb-3 border-b border-gray-100 dark:border-gray-800">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">colors</span>
          </div>
          <div className="space-y-1.5">
            {CLASSES.map((cls) => {
              const c = CLASS_COLORS[cls];
              return (
                <div key={cls} className="flex items-center gap-1.5">
                  <span className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${c.dot}`} />
                  <span className="text-sm text-gray-500 dark:text-gray-400">{cls}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Details / Add / Placeholder */}
        <div className="flex-1 min-h-0 flex flex-col">
          {adding ? (
            <AddPanel onAdd={onAdd} onClose={closePanel} />
          ) : selectedAssignment ? (
            <DetailPanel a={selectedAssignment} onUpdate={onUpdate} onDelete={onDelete} onClose={closePanel} />
          ) : (
            <PlaceholderPanel />
          )}
        </div>
      </div>
    </div>
  );
}
