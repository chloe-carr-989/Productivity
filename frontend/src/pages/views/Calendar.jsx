import { useMemo, useState } from "react";

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function startOfWeekMonday(d) {
  const x = startOfDay(d);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(x, diff);
}

function fmtDayLabel(d) {
  return d.toLocaleDateString(undefined, { weekday: "short" });
}

function fmtMonthDay(d) {
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function isoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// returns [solidColor, fadedColor] as tailwind bg classes
function classColors(cls) {
  const map = {
    "AI/ML":        ["bg-pink-400 dark:bg-pink-400",   "bg-pink-200/60 dark:bg-pink-900/40"],
    Principles:     ["bg-orange-400 dark:bg-orange-400", "bg-orange-200/60 dark:bg-orange-900/40"],
    "Software dev": ["bg-teal-400 dark:bg-teal-400",   "bg-teal-200/60 dark:bg-teal-900/40"],
    "Data mining":  ["bg-cyan-400 dark:bg-cyan-400",   "bg-cyan-200/60 dark:bg-cyan-900/40"],
    "Computer org": ["bg-lime-400 dark:bg-lime-400",   "bg-lime-200/60 dark:bg-lime-900/40"],
  };
  return map[cls] || ["bg-gray-400 dark:bg-gray-400", "bg-gray-200/60 dark:bg-gray-700/40"];
}

// fill percent based on status
function statusFill(status) {
  if (status === "done")        return 100;
  if (status === "almost done") return 75;
  if (status === "just started") return 35;
  return 10; // not started
}

function normalizeDue(a) {
  const s = a.dueDate || a.due_date || "";
  if (!s) return null;
  const t = new Date(`${String(s).slice(0, 10)}T00:00:00`).getTime();
  return Number.isFinite(t) ? t : null;
}

function AssignmentBlock({ a }) {
  const fill = statusFill(a.status);
  const [solid, faded] = classColors(a.class);

  return (
    <div
      title={`${a.title || "(untitled)"}\n${a.class || ""}\n${a.status || ""} · ${a.length || ""}`}
      className={`relative w-full rounded overflow-hidden h-6 ${faded} border border-black/5 dark:border-white/10`}
    >
      {/* solid fill from left */}
      <div
        className={`absolute inset-y-0 left-0 ${solid}`}
        style={{ width: `${fill}%` }}
        aria-hidden
      />
      {/* label on top */}
      <div className="absolute inset-0 flex items-center px-1.5 overflow-hidden">
        <span className="text-[11px] font-medium text-gray-900 dark:text-gray-100 truncate leading-none">
          {a.title || "(untitled)"}
        </span>
      </div>
    </div>
  );
}

export default function CalendarView({ assignments }) {
  const [weekOffset, setWeekOffset] = useState(0);

  const { start, endExclusive, days } = useMemo(() => {
    const today = new Date();
    const start = addDays(startOfWeekMonday(today), weekOffset * 7);
    const endExclusive = addDays(start, 28);
    const days = Array.from({ length: 28 }, (_, i) => addDays(start, i));
    return { start, endExclusive, days };
  }, [weekOffset]);

  const filtered = useMemo(() => {
    const startT = start.getTime();
    const endT = endExclusive.getTime();
    return (assignments || [])
      .filter((a) => a && a.status !== "done")
      .map((a) => ({ ...a, _dueT: normalizeDue(a) }))
      .filter((a) => a._dueT !== null && a._dueT >= startT && a._dueT < endT)
      .sort((a, b) => a._dueT - b._dueT);
  }, [assignments, start, endExclusive]);

  const byDay = useMemo(() => {
    const map = new Map();
    for (const d of days) map.set(isoDate(d), []);
    for (const a of filtered) {
      const key = isoDate(new Date(a._dueT));
      if (!map.has(key)) continue;
      map.get(key).push(a);
    }
    return map;
  }, [filtered, days]);

  const rangeLabel = useMemo(() => {
    const a = start;
    const b = addDays(endExclusive, -1);
    return `${fmtMonthDay(a)} – ${fmtMonthDay(b)}`;
  }, [start, endExclusive]);

  const dayLabels = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => fmtDayLabel(addDays(start, i)));
  }, [start]);

  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4 h-full flex flex-col"> 
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <div className="text-sm text-gray-600 dark:text-gray-300">calendar</div>
          <div className="font-semibold text-gray-900 dark:text-gray-100">{rangeLabel}</div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            color = class · fill = progress
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
            onClick={() => setWeekOffset((v) => v - 1)}
            title="previous 4 weeks"
          >
            prev
          </button>
          <button
            type="button"
            className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
            onClick={() => setWeekOffset(0)}
            title="jump to current"
          >
            today
          </button>
          <button
            type="button"
            className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
            onClick={() => setWeekOffset((v) => v + 1)}
            title="next 4 weeks"
          >
            next
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-2">
        {dayLabels.map((lbl) => (
          <div key={lbl} className="text-xs text-gray-500 dark:text-gray-400 px-1">
            {lbl}
          </div>
        ))}

        {days.map((d) => {
          const key = isoDate(d);
          const list = byDay.get(key) || [];
          const isToday = isoDate(new Date()) === key;

          return (
            <div
              key={key}
              className={`min-h-[72px] rounded-lg border p-2 bg-white dark:bg-gray-900 ${
                isToday
                  ? "border-gray-900/40 dark:border-gray-100/30"
                  : "border-gray-200 dark:border-gray-700"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{d.getDate()}</div>
                {list.length ? (
                  <div className="text-[10px] text-gray-400 dark:text-gray-500">{list.length}</div>
                ) : null}
              </div>

              <div className="flex flex-col gap-1">
                {list.slice(0, 8).map((a) => (
                  <AssignmentBlock key={a.id || `${a.title}_${a._dueT}`} a={a} />
                ))}
                {list.length > 8 ? (
                  <div className="text-[10px] text-gray-500 dark:text-gray-400 px-0.5">
                    +{list.length - 8} more
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}