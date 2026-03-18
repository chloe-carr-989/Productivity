import { useMemo, useState } from "react";

const CLASSES = ["AI/ML", "Principles", "Software dev", "Data mining", "Computer org"];

const CLASS_COLORS = {
  "AI/ML":        { dot: "bg-pink-500",   border: "border-pink-400 dark:border-pink-600",   label: "text-pink-700 dark:text-pink-300" },
  "Principles":   { dot: "bg-orange-500", border: "border-orange-400 dark:border-orange-600", label: "text-orange-700 dark:text-orange-300" },
  "Software dev": { dot: "bg-teal-500",   border: "border-teal-400 dark:border-teal-600",   label: "text-teal-700 dark:text-teal-300" },
  "Data mining":  { dot: "bg-cyan-500",   border: "border-cyan-400 dark:border-cyan-600",   label: "text-cyan-700 dark:text-cyan-300" },
  "Computer org": { dot: "bg-lime-500",   border: "border-lime-400 dark:border-lime-600",   label: "text-lime-700 dark:text-lime-300" },
};

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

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

// Returns all days to display for a given month (Mon-Sun grid, padded with adjacent-month days)
function getMonthGrid(year, month) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  // Monday-start: shift so Mon=0 … Sun=6
  const firstDow = (firstDay.getDay() + 6) % 7;
  const lastDow = (lastDay.getDay() + 6) % 7;

  const start = new Date(firstDay);
  start.setDate(start.getDate() - firstDow);

  const end = new Date(lastDay);
  end.setDate(end.getDate() + (6 - lastDow));

  const days = [];
  const cur = new Date(start);
  while (cur <= end) {
    days.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return days;
}

export default function CalendarView({ assignments }) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  };

  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  };

  const days = useMemo(() => getMonthGrid(year, month), [year, month]);

  const byDay = useMemo(() => {
    const map = new Map();
    for (const d of days) map.set(isoDate(d), []);

    for (const a of (assignments || [])) {
      if (!a || a.status === "done") continue;
      const t = normalizeDue(a);
      if (t === null) continue;
      const key = isoDate(new Date(t));
      if (map.has(key)) map.get(key).push(a);
    }
    return map;
  }, [assignments, days]);

  const todayStr = isoDate(today);
  const numRows = days.length / 7;

  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 overflow-hidden">

      {/* Compact header: centered month, arrows top-right */}
      <div className="flex items-center px-3 py-1.5 border-b border-gray-100 dark:border-gray-800">
        <div className="flex-1" />
        <span className="text-sm font-medium text-gray-800 dark:text-gray-200 select-none">
          {MONTH_NAMES[month]} {year}
        </span>
        <div className="flex-1 flex justify-end items-center gap-0.5">
          <button
            type="button"
            onClick={prevMonth}
            className="w-6 h-6 flex items-center justify-center rounded text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-base leading-none"
            title="previous month"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={nextMonth}
            className="w-6 h-6 flex items-center justify-center rounded text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-base leading-none"
            title="next month"
          >
            ›
          </button>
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
      <div className="grid grid-cols-7">
        {days.map((d, i) => {
          const key = isoDate(d);
          const list = byDay.get(key) || [];
          const isCurrentMonth = d.getMonth() === month;
          const isToday = key === todayStr;
          const col = i % 7;
          const row = Math.floor(i / 7);
          const isLastRow = row === numRows - 1;
          const isLastCol = col === 6;

          return (
            <div
              key={key}
              className={[
                "p-1.5 align-top",
                !isLastRow ? "border-b border-gray-100 dark:border-gray-800" : "",
                !isLastCol ? "border-r border-gray-100 dark:border-gray-800" : "",
              ].join(" ")}
            >
              {/* Date number */}
              <div className="mb-1">
                <span className={[
                  "inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px]",
                  isToday
                    ? "bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-900 font-semibold"
                    : isCurrentMonth
                    ? "text-gray-600 dark:text-gray-400"
                    : "text-gray-300 dark:text-gray-700",
                ].join(" ")}>
                  {d.getDate()}
                </span>
              </div>

              {/* Assignment items */}
              <div className="flex flex-col gap-0.5">
                {list.map((a) => {
                  const colors = CLASS_COLORS[a.class] || {
                    border: "border-gray-400 dark:border-gray-600",
                    label: "text-gray-600 dark:text-gray-400",
                  };
                  return (
                    <div
                      key={a.id || `${a.title}_${key}`}
                      className={`border-l-2 ${colors.border} pl-1 py-0.5 rounded-r-sm bg-gray-50 dark:bg-gray-800/50`}
                      title={`${a.title || "(untitled)"} · ${a.class} · ${a.status}`}
                    >
                      <span className={`text-[11px] leading-snug ${colors.label} block`}>
                        {a.title || "(untitled)"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 px-3 py-2 border-t border-gray-100 dark:border-gray-800">
        {CLASSES.map((cls) => {
          const colors = CLASS_COLORS[cls];
          return (
            <div key={cls} className="flex items-center gap-1.5">
              <span className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${colors.dot}`} />
              <span className="text-xs text-gray-500 dark:text-gray-400">{cls}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
