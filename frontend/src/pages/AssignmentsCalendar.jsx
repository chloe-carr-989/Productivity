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
  const diff = day === 0 ? -6 : 1 - day; // monday=1 ... sunday=0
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

function classBg(cls) {
  const map = {
    "AI/ML": "bg-pink-200/70 dark:bg-pink-400/25",
    Principles: "bg-orange-200/70 dark:bg-orange-400/25",
    "Software dev": "bg-teal-200/70 dark:bg-teal-400/25",
    "Data mining": "bg-cyan-200/70 dark:bg-cyan-400/25",
    "Computer org": "bg-lime-200/70 dark:bg-lime-400/25",
  };
  return map[cls] || "bg-gray-200/70 dark:bg-gray-700/40";
}

function lengthSize(length) {
  if (length === "long") return "w-3 h-3";
  if (length === "medium") return "w-2.5 h-2.5";
  return "w-2 h-2";
}

function statusFill(status) {
  if (status === "almost done") return 85;
  if (status === "just started") return 45;
  return 10;
}

function normalizeDue(a) {
  const s = a.dueDate || a.due_date || "";
  if (!s) return null;
  const t = new Date(`${String(s).slice(0, 10)}T00:00:00`).getTime();
  return Number.isFinite(t) ? t : null;
}

function Marker({ a }) {
  const fill = statusFill(a.status);
  const size = lengthSize(a.length);
  return (
    <div
      title={`${a.title || "(untitled)"}\n${a.class || ""}\n${a.status || ""} • ${a.length || ""}`}
      className={`relative rounded-full ${size} ${classBg(a.class)} border border-gray-300/70 dark:border-gray-600/60`}
    >
      <div className="absolute inset-0 rounded-full overflow-hidden" aria-hidden>
        <div
          className="absolute bottom-0 left-0 right-0 bg-gray-900/35 dark:bg-white/25"
          style={{ height: `${fill}%` }}
        />
      </div>
    </div>
  );
}

export default function AssignmentsCalendar({ assignments }) {
  const [weekOffset, setWeekOffset] = useState(0);

  const { start, endExclusive, days } = useMemo(() => {
    const today = new Date();
    const start = addDays(startOfWeekMonday(today), weekOffset * 7);
    const endExclusive = addDays(start, 28); // current week + next 3 weeks
    const days = Array.from({ length: 28 }, (_, i) => addDays(start, i));
    return { start, endExclusive, days };
  }, [weekOffset]);

  const filtered = useMemo(() => {
    const startT = start.getTime();
    const endT = endExclusive.getTime();
    return (assignments || [])
      .filter((a) => a && a.status !== "done") // hide done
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
    <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <div className="text-sm text-gray-600 dark:text-gray-300">calendar</div>
          <div className="font-semibold text-gray-900 dark:text-gray-100">{rangeLabel}</div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            markers: color=class, size=short/medium/long, fill=progress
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
              <div className="flex items-center justify-between">
                <div className="text-xs text-gray-500 dark:text-gray-400">{d.getDate()}</div>
                {list.length ? (
                  <div className="text-[10px] text-gray-400 dark:text-gray-500">{list.length}</div>
                ) : null}
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {list.slice(0, 10).map((a) => (
                  <Marker key={a.id || `${a.title}_${a._dueT}`} a={a} />
                ))}
                {list.length > 10 ? (
                  <div className="text-[10px] text-gray-500 dark:text-gray-400">
                    +{list.length - 10}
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
