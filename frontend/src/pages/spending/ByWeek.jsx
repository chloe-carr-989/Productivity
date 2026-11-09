// ByWeek.jsx
import { useEffect, useMemo, useState } from "react";

const API_BASE = "http://localhost:5500";

function isoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseIsoLocal(s) {
  if (!s) return null;
  // keep it local-time stable
  return new Date(`${String(s).trim()}T00:00:00`);
}

function startOfWeekMonday(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = x.getDay(); // 0..6 (sun..sat)
  const diff = (day + 6) % 7; // monday -> 0
  x.setDate(x.getDate() - diff);
  return x;
}

function addDays(d, n) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
}

function fmtRangeLabel(start) {
  const end = addDays(start, 6);
  const opts = { month: "short", day: "numeric" };
  const s = start.toLocaleDateString(undefined, opts);
  const e = end.toLocaleDateString(undefined, opts);
  return `${s} – ${e}`;
}

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function polarToCartesian(cx, cy, r, angleRad) {
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  };
}

function arcPath(cx, cy, r, a0, a1) {
  const p0 = polarToCartesian(cx, cy, r, a0);
  const p1 = polarToCartesian(cx, cy, r, a1);
  const largeArc = a1 - a0 > Math.PI ? 1 : 0;
  // sweep 1 (clockwise)
  return `M ${cx} ${cy} L ${p0.x} ${p0.y} A ${r} ${r} 0 ${largeArc} 1 ${p1.x} ${p1.y} Z`;
}

function PieChart({ slices }) {
  const w = 560;
  const h = 340;
  const cx = 240;
  const cy = 170;
  const r = 130;

  const total = slices.reduce((s, x) => s + x.value, 0);
  if (!total) return null;

  const colors = [
    "#3BC0C7",
    "#F47C74",
    "#79A7F2",
    "#F24E3D",
    "#F3B21A",
    "#2DBE6C",
    "#7C56D8",
    "#FF8A3D",
    "#5AC8FA",
    "#A3A3A3",
  ];

  let a = -Math.PI / 2; // start at top
  const arcs = slices.map((s, i) => {
    const frac = s.value / total;
    const a0 = a;
    const a1 = a + frac * Math.PI * 2;
    a = a1;
    const mid = (a0 + a1) / 2;

    const labelR0 = r - 6;
    const labelR1 = r + 18;
    const p0 = polarToCartesian(cx, cy, labelR0, mid);
    const p1 = polarToCartesian(cx, cy, labelR1, mid);

    const right = Math.cos(mid) >= 0;
    const anchorX = right ? w - 20 : 20;
    const labelY = clamp(p1.y, 22, h - 22);

    const pct = (frac * 100).toFixed(1);

    return {
      key: `${s.label}-${i}`,
      label: s.label,
      value: s.value,
      pct,
      color: colors[i % colors.length],
      d: arcPath(cx, cy, r, a0, a1),
      p0,
      p1: { x: p1.x, y: labelY },
      anchorX,
      right,
    };
  });

  const minLabelGap = 18;
  const adjustLabelY = (items) => {
    const sorted = [...items].sort((a, b) => a.p1.y - b.p1.y);
    let last = 22 - minLabelGap;
    for (const item of sorted) {
      item.p1.y = Math.max(item.p1.y, last + minLabelGap);
      last = item.p1.y;
    }
    for (let i = sorted.length - 1; i >= 0; i -= 1) {
      const item = sorted[i];
      if (item.p1.y > h - 22) {
        item.p1.y = h - 22;
      }
      if (i > 0 && sorted[i - 1].p1.y > item.p1.y - minLabelGap) {
        sorted[i - 1].p1.y = item.p1.y - minLabelGap;
      }
    }
  };

  const left = arcs.filter((a) => !a.right);
  const right = arcs.filter((a) => a.right);
  adjustLabelY(left);
  adjustLabelY(right);

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-full h-full"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="spending by category pie chart"
    >
      {arcs.map((x) => (
        <path key={x.key} d={x.d} fill={x.color} />
      ))}

      {arcs.map((x) => (
        <g key={`${x.key}-label`}>
          <circle cx={x.p0.x} cy={x.p0.y} r="2.5" fill="#9CA3AF" />
          <polyline
            points={`${x.p0.x},${x.p0.y} ${x.p1.x},${x.p1.y} ${x.anchorX},${x.p1.y}`}
            fill="none"
            stroke="#9CA3AF"
            strokeWidth="1.25"
          />
          <text
            x={x.anchorX}
            y={x.p1.y - 4}
            textAnchor={x.right ? "end" : "start"}
            fontSize="14"
            fill="#E5E7EB"
          >
            {x.label}
          </text>
          {/* percentages removed */}
        </g>
      ))}
    </svg>
  );
}

function GraphSkeleton({ className = "" }) {
  return (
    <div className={`w-full h-full rounded bg-gray-100 dark:bg-gray-700/40 animate-pulse ${className}`} />
  );
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`request failed (${res.status}) ${text}`.trim());
  }
  return res.json();
}

function money(n) {
  const x = Number.isFinite(n) ? n : 0;
  return `$${x.toFixed(2)}`;
}

export default function ByWeek() {
  const [weekStartIso, setWeekStartIso] = useState(() => {
    const saved = localStorage.getItem("byweek.start");
    if (saved) return saved;
    const now = new Date();
    return isoDate(startOfWeekMonday(now));
  });
  const [weekEndIso, setWeekEndIso] = useState(() => {
    const saved = localStorage.getItem("byweek.end");
    if (saved) return saved;
    const now = new Date();
    return isoDate(addDays(startOfWeekMonday(now), 6));
  });

  const [groceries, setGroceries] = useState([]);
  const [dining, setDining] = useState([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
    const [includeM, setIncludeM] = useState(() => {
    const saved = localStorage.getItem("byweek.includeM");
    return saved === "true";
  });
  
  
  const weekStart = useMemo(() => parseIsoLocal(weekStartIso), [weekStartIso]);
  const weekEnd = useMemo(() => parseIsoLocal(weekEndIso), [weekEndIso]);
  const weekEndExclusive = useMemo(
    () => (weekEnd ? addDays(weekEnd, 1) : null),
    [weekEnd]
  );
  
    useEffect(() => {
      localStorage.setItem("byweek.includeM", String(includeM));
    }, [includeM]);

  useEffect(() => {
    if (!weekStart || !weekEnd) return;
    if (weekEnd < weekStart) {
      setWeekEndIso(weekStartIso);
    }
  }, [weekStart, weekEnd, weekStartIso]);

  useEffect(() => {
    localStorage.setItem("byweek.start", weekStartIso);
  }, [weekStartIso]);

  useEffect(() => {
    localStorage.setItem("byweek.end", weekEndIso);
  }, [weekEndIso]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setErr("");

    Promise.allSettled([
      fetchJson(`${API_BASE}/api/purchases/groceries`),
      fetchJson(`${API_BASE}/api/purchases/`),
    ])
      .then((results) => {
        if (!alive) return;

        const [g, d] = results;

        if (g.status === "fulfilled") setGroceries(Array.isArray(g.value) ? g.value : []);
        else setGroceries([]);

        if (d.status === "fulfilled") setDining(Array.isArray(d.value) ? d.value : []);
        else setDining([]);

        if (g.status === "rejected" && d.status === "rejected") {
          setErr("could not load data (check backend server + routes)");
        } else if (g.status === "rejected") {
          setErr("groceries endpoint not available (pie chart needs groceries food_type)");
        } else {
          setErr("");
        }
      })
      .catch(() => {
        if (!alive) return;
        setErr("could not load data");
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  const groceriesThisWeek = useMemo(() => {
    if (!weekStart || !weekEndExclusive) return [];
    return groceries.filter((r) => {
      const d = parseIsoLocal(r.date);
      if (!d) return false;
      return d >= weekStart && d < weekEndExclusive;
    });
  }, [groceries, weekStart, weekEndExclusive]);

  const diningThisWeek = useMemo(() => {
    if (!weekStart || !weekEndExclusive) return [];
    return dining.filter((r) => {
      const d = parseIsoLocal(r.date);
      if (!d) return false;
      return d >= weekStart && d < weekEndExclusive;
    });
  }, [dining, weekStart, weekEndExclusive]);

  const pieSlices = useMemo(() => {
    const m = new Map();
    for (const r of groceriesThisWeek) {
      const k = String(r.food_type || "").trim() || "other";
      const v = Number(r.price);
      if (!Number.isFinite(v)) continue;
      m.set(k, (m.get(k) || 0) + v);
    }
    const arr = Array.from(m.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);
    return arr;
  }, [groceriesThisWeek]);

  const rates = useMemo(() => {
    const groceriesForRates = includeM
      ? groceriesThisWeek
      : groceriesThisWeek.filter(
          (x) => String(x.person || "").toLowerCase() !== "m"
        );

    const groceryTotal = groceriesForRates.reduce(
      (s, r) => s + (Number.isFinite(Number(r.price)) ? Number(r.price) : 0),
      0
    );
    const diningTotal = diningThisWeek.reduce((s, r) => s + (Number.isFinite(Number(r.amount)) ? Number(r.amount) : 0), 0);
    const total = groceryTotal + diningTotal;

    const days = weekStart && weekEnd
      ? Math.max(1, Math.round((weekEnd - weekStart) / (1000 * 60 * 60 * 24)) + 1)
      : 7;
    const perDay = total / days;
    const perWeek = perDay * 7;

    const groceryPerDay = groceryTotal / days;
    const diningPerDay = diningTotal / days;
    const groceryPerWeek = groceryPerDay * 7;
    const diningPerWeek = diningPerDay * 7;

    return {
      groceryTotal,
      diningTotal,
      total,
      perDay,
      perWeek,
      groceryPerDay,
      diningPerDay,
      groceryPerWeek,
      diningPerWeek,
      days,
    };
  }, [groceriesThisWeek, diningThisWeek, weekStart, weekEnd, includeM]);

  const title = useMemo(() => {
    if (!weekStart || !weekEnd) return "";
    const opts = { month: "short", day: "numeric" };
    const s = weekStart.toLocaleDateString(undefined, opts);
    const e = weekEnd.toLocaleDateString(undefined, opts);
    return `${s} – ${e}`;
  }, [weekStart, weekEnd]);

  return (
    <div className="max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">By Week</h2>
          <div className="text-sm text-gray-600 dark:text-gray-300">{title}</div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-700 dark:text-gray-200">Start date</label>
          <input
            type="date"
            value={weekStartIso}
            onChange={(e) => setWeekStartIso(e.target.value)}
            className="border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
          />
          <label className="text-sm text-gray-700 dark:text-gray-200">End date</label>
          <input
            type="date"
            value={weekEndIso}
            onChange={(e) => setWeekEndIso(e.target.value)}
            className="border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
          />
        </div>
      </div>

      {err && (
        <div className="mb-4 text-sm text-red-700 dark:text-red-300">
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded shadow p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              spending by category
            </h3>
            {loading && (
              <div className="text-sm text-gray-600 dark:text-gray-300">loading…</div>
            )}
          </div>

          <div className={loading || pieSlices.length > 0 ? "h-[340px] overflow-hidden" : ""}>
            {loading ? (
              <GraphSkeleton />
            ) : pieSlices.length > 0 ? (
              <PieChart slices={pieSlices} />
            ) : (
              <div className="text-sm text-gray-600 dark:text-gray-300">no data for this week</div>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded shadow p-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
            spending rates
          </h3>
          <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 mb-3">
            <input
              type="checkbox"
              checked={includeM}
              onChange={(e) => setIncludeM(e.target.checked)}
              className="h-4 w-4"
            />
            include person = m
          </label>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700 dark:text-gray-200">total in range</div>
              <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">{money(rates.total)}</div>
            </div>

            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700 dark:text-gray-200">average per day</div>
              <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">{money(rates.perDay)}</div>
            </div>

            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700 dark:text-gray-200">estimated per week</div>
              <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">{money(rates.perWeek)}</div>
            </div>

            <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
              <div className="text-sm text-gray-700 dark:text-gray-200 mb-2">breakdown</div>

              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600 dark:text-gray-300">groceries (total)</div>
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">{money(rates.groceryTotal)}</div>
              </div>

              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600 dark:text-gray-300">groceries (day)</div>
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">{money(rates.groceryPerDay)}</div>
              </div>

              <div className="mt-2 flex items-center justify-between">
                <div className="text-sm text-gray-600 dark:text-gray-300">groceries (week est.)</div>
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">{money(rates.groceryPerWeek)}</div>
              </div>

              <div className="mt-2 flex items-center justify-between">
                <div className="text-sm text-gray-600 dark:text-gray-300">dining dollars (total)</div>
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">{money(rates.diningTotal)}</div>
              </div>

              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600 dark:text-gray-300">dining dollars (day)</div>
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">{money(rates.diningPerDay)}</div>
              </div>

              <div className="mt-2 flex items-center justify-between">
                <div className="text-sm text-gray-600 dark:text-gray-300">dining dollars (week est.)</div>
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">{money(rates.diningPerWeek)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 bg-white dark:bg-gray-800 rounded shadow p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            range items
          </h3>
          <div className="text-sm text-gray-600 dark:text-gray-300">
            groceries: {groceriesThisWeek.length} · dining: {diningThisWeek.length}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr className="bg-gray-100 dark:bg-gray-700 text-left">
                <th className="p-2 border border-gray-300 dark:border-gray-600">date</th>
                <th className="p-2 border border-gray-300 dark:border-gray-600">kind</th>
                <th className="p-2 border border-gray-300 dark:border-gray-600">place</th>
                <th className="p-2 border border-gray-300 dark:border-gray-600">item / category</th>
                <th className="p-2 border border-gray-300 dark:border-gray-600">amount</th>
              </tr>
            </thead>
            <tbody>
              {[
                ...groceriesThisWeek.map((r) => ({
                  key: `g-${r.id ?? Math.random()}`,
                  date: r.date || "",
                  kind: "groceries",
                  place: r.place || "",
                  item: `${r.food || ""}${r.food_type ? ` (${r.food_type})` : ""}`.trim(),
                  amt: Number.isFinite(Number(r.price)) ? Number(r.price) : 0,
                })),
                ...diningThisWeek.map((r) => ({
                  key: `d-${r.id ?? Math.random()}`,
                  date: r.date || "",
                  kind: "dining",
                  place: r.place || "",
                  item: (r.items || "").trim(),
                  amt: Number.isFinite(Number(r.amount)) ? Number(r.amount) : 0,
                })),
              ]
                .sort((a, b) => String(a.date).localeCompare(String(b.date)) || a.kind.localeCompare(b.kind))
                .map((row) => (
                  <tr key={row.key} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">{row.date}</td>
                    <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">{row.kind}</td>
                    <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">{row.place}</td>
                    <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">{row.item}</td>
                    <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">
                      {money(row.amt)}
                    </td>
                  </tr>
                ))}

              {groceriesThisWeek.length === 0 && diningThisWeek.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="p-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300"
                  >
                    no rows for this week
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
