import { useEffect, useMemo, useState } from "react";

const API_BASE = "http://localhost:5500";

// ─── helpers ─────────────────────────────────────────────────────────────────

function parseIsoLocal(s) {
  if (!s) return null;
  return new Date(`${String(s).trim()}T00:00:00`);
}

function startOfWeekMonday(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - diff);
  return x;
}

function addDays(d, n) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
}

function isoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function fmtWeekLabel(d) {
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function money(n) {
  return `$${(Number.isFinite(n) ? n : 0).toFixed(2)}`;
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`request failed (${res.status})`);
  return res.json();
}

// ─── shared chart colors ──────────────────────────────────────────────────────

const PALETTE = [
  "#3BC0C7", "#F47C74", "#79A7F2", "#F24E3D", "#F3B21A",
  "#2DBE6C", "#7C56D8", "#FF8A3D", "#5AC8FA", "#A3A3A3",
];

// ─── PieChart (reused from ByWeek) ───────────────────────────────────────────

function polarToCartesian(cx, cy, r, a) {
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}
function arcPath(cx, cy, r, a0, a1) {
  const p0 = polarToCartesian(cx, cy, r, a0);
  const p1 = polarToCartesian(cx, cy, r, a1);
  const lg = a1 - a0 > Math.PI ? 1 : 0;
  return `M ${cx} ${cy} L ${p0.x} ${p0.y} A ${r} ${r} 0 ${lg} 1 ${p1.x} ${p1.y} Z`;
}
function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

function PieChart({ slices, label = "pie chart" }) {
  const w = 420, h = 240, cx = 160, cy = 120, r = 90;
  const total = slices.reduce((s, x) => s + x.value, 0);
  if (!total)
    return <div className="text-sm text-gray-500 dark:text-gray-400">no data</div>;

  let a = -Math.PI / 2;
  const arcs = slices.map((s, i) => {
    const frac = s.value / total;
    const a0 = a, a1 = a + frac * Math.PI * 2;
    a = a1;
    const mid = (a0 + a1) / 2;
    const lR0 = r - 5, lR1 = r + 14;
    const p0 = polarToCartesian(cx, cy, lR0, mid);
    const p1raw = polarToCartesian(cx, cy, lR1, mid);
    const right = Math.cos(mid) >= 0;
    return {
      key: `${s.label}-${i}`,
      label: s.label,
      color: PALETTE[i % PALETTE.length],
      d: arcPath(cx, cy, r, a0, a1),
      p0,
      p1: { x: p1raw.x, y: clamp(p1raw.y, 14, h - 14) },
      anchorX: right ? w - 10 : 10,
      right,
    };
  });

  const minGap = 15;
  const adjustY = (items) => {
    const sorted = [...items].sort((a, b) => a.p1.y - b.p1.y);
    let last = 14 - minGap;
    for (const it of sorted) { it.p1.y = Math.max(it.p1.y, last + minGap); last = it.p1.y; }
    for (let i = sorted.length - 1; i >= 0; i--) {
      if (sorted[i].p1.y > h - 14) sorted[i].p1.y = h - 14;
      if (i > 0 && sorted[i - 1].p1.y > sorted[i].p1.y - minGap)
        sorted[i - 1].p1.y = sorted[i].p1.y - minGap;
    }
  };
  adjustY(arcs.filter(a => !a.right));
  adjustY(arcs.filter(a => a.right));

  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} className="max-w-full h-auto" aria-label={label}>
      {arcs.map(x => <path key={x.key} d={x.d} fill={x.color} />)}
      {arcs.map(x => (
        <g key={`${x.key}-lbl`}>
          <circle cx={x.p0.x} cy={x.p0.y} r="2.5" fill="#9CA3AF" />
          <polyline
            points={`${x.p0.x},${x.p0.y} ${x.p1.x},${x.p1.y} ${x.anchorX},${x.p1.y}`}
            fill="none" stroke="#9CA3AF" strokeWidth="1.25"
          />
          <text x={x.anchorX} y={x.p1.y - 3}
            textAnchor={x.right ? "end" : "start"} fontSize="11" fill="#E5E7EB">
            {x.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

// ─── StackedAreaChart ─────────────────────────────────────────────────────────
// weeks: [{ label, cVal, mVal }]  (c = person c, m = person m stacked on top)

function StackedAreaChart({ weeks }) {
  if (!weeks.length)
    return <div className="text-sm text-gray-500 dark:text-gray-400">no data</div>;

  const W = 460, H = 200;
  const pad = { top: 18, right: 16, bottom: 40, left: 44 };
  const iW = W - pad.left - pad.right;
  const iH = H - pad.top - pad.bottom;

  const maxVal = Math.max(...weeks.map(w => w.cVal + w.mVal), 1);
  const yTicks = 4;

  const scaleX = (i) => pad.left + (i / Math.max(weeks.length - 1, 1)) * iW;
  const scaleY = (v) => pad.top + iH - (v / maxVal) * iH;

  // bottom layer: just cVal
  const cPoints = weeks.map((w, i) => [scaleX(i), scaleY(w.cVal)]);
  // top of stacked: cVal + mVal
  const stackPoints = weeks.map((w, i) => [scaleX(i), scaleY(w.cVal + w.mVal)]);

  const polyLine = (pts) => pts.map(p => p.join(",")).join(" ");

  // area path helpers
  const areaPath = (topPts, bottomPts) => {
    const top = topPts.map(p => p.join(",")).join(" ");
    const bottomRev = [...bottomPts].reverse().map(p => p.join(",")).join(" ");
    return `M ${top} L ${bottomRev} Z`;
  };

  // baseline (y = bottom)
  const baselinePoints = weeks.map((_, i) => [scaleX(i), pad.top + iH]);

  // y-axis labels
  const yLabels = Array.from({ length: yTicks + 1 }, (_, i) => {
    const v = (maxVal * i) / yTicks;
    return { v, y: scaleY(v) };
  });

  // x-axis: show every other label if many weeks
  const step = weeks.length > 10 ? Math.ceil(weeks.length / 8) : 1;

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="max-w-full h-auto" aria-label="grocery spending by week">
      {/* y-axis gridlines + labels */}
      {yLabels.map(({ v, y }) => (
        <g key={v}>
          <line x1={pad.left} x2={pad.left + iW} y1={y} y2={y}
            stroke="#374151" strokeWidth="0.75" strokeDasharray="3,3" />
          <text x={pad.left - 6} y={y + 4} textAnchor="end" fontSize="11" fill="#9CA3AF">
            ${v.toFixed(0)}
          </text>
        </g>
      ))}

      {/* stacked area: m layer (top) */}
      {weeks.some(w => w.mVal > 0) && (
        <path
          d={areaPath(stackPoints, cPoints)}
          fill="#79A7F2" opacity="0.55"
        />
      )}
      {/* area: c layer (bottom) */}
      <path
        d={areaPath(cPoints, baselinePoints)}
        fill="#3BC0C7" opacity="0.55"
      />

      {/* lines on top */}
      {weeks.some(w => w.mVal > 0) && (
        <polyline points={polyLine(stackPoints)} fill="none" stroke="#79A7F2" strokeWidth="2" />
      )}
      <polyline points={polyLine(cPoints)} fill="none" stroke="#3BC0C7" strokeWidth="2" />

      {/* x-axis labels */}
      {weeks.map((w, i) => {
        if (i % step !== 0) return null;
        return (
          <text key={i} x={scaleX(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#9CA3AF"
            transform={`rotate(-35, ${scaleX(i)}, ${H - 8})`}>
            {w.label}
          </text>
        );
      })}

      {/* legend */}
      <rect x={pad.left} y={pad.top - 2} width="10" height="10" fill="#3BC0C7" opacity="0.8" rx="2" />
      <text x={pad.left + 14} y={pad.top + 8} fontSize="11" fill="#E5E7EB">person c</text>
      <rect x={pad.left + 72} y={pad.top - 2} width="10" height="10" fill="#79A7F2" opacity="0.8" rx="2" />
      <text x={pad.left + 86} y={pad.top + 8} fontSize="11" fill="#E5E7EB">person m</text>
    </svg>
  );
}

// ─── LineChart (for dining dollars, single series) ────────────────────────────

function LineChart({ weeks, color = "#F47C74" }) {
  if (!weeks.length)
    return <div className="text-sm text-gray-500 dark:text-gray-400">no data</div>;

  const W = 460, H = 200;
  const pad = { top: 18, right: 16, bottom: 40, left: 44 };
  const iW = W - pad.left - pad.right;
  const iH = H - pad.top - pad.bottom;

  const maxVal = Math.max(...weeks.map(w => w.val), 1);
  const yTicks = 4;

  const scaleX = (i) => pad.left + (i / Math.max(weeks.length - 1, 1)) * iW;
  const scaleY = (v) => pad.top + iH - (v / maxVal) * iH;

  const pts = weeks.map((w, i) => [scaleX(i), scaleY(w.val)]);
  const baselinePts = weeks.map((_, i) => [scaleX(i), pad.top + iH]);
  const yLabels = Array.from({ length: yTicks + 1 }, (_, i) => ({
    v: (maxVal * i) / yTicks,
    y: scaleY((maxVal * i) / yTicks),
  }));
  const step = weeks.length > 10 ? Math.ceil(weeks.length / 8) : 1;
  const areaD = [...pts, ...[...baselinePts].reverse()].map(p => p.join(",")).join(" ");

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="max-w-full h-auto" aria-label="dining spending by week">
      {yLabels.map(({ v, y }) => (
        <g key={v}>
          <line x1={pad.left} x2={pad.left + iW} y1={y} y2={y}
            stroke="#374151" strokeWidth="0.75" strokeDasharray="3,3" />
          <text x={pad.left - 6} y={y + 4} textAnchor="end" fontSize="11" fill="#9CA3AF">
            ${v.toFixed(0)}
          </text>
        </g>
      ))}
      <path d={`M ${areaD} Z`} fill={color} opacity="0.3" />
      <polyline points={pts.map(p => p.join(",")).join(" ")} fill="none" stroke={color} strokeWidth="2.5" />
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.5" fill={color} />
      ))}
      {weeks.map((w, i) => {
        if (i % step !== 0) return null;
        return (
          <text key={i} x={scaleX(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#9CA3AF"
            transform={`rotate(-35, ${scaleX(i)}, ${H - 8})`}>
            {w.label}
          </text>
        );
      })}
    </svg>
  );
}

// ─── bucket records into calendar weeks ──────────────────────────────────────

function buildGroceryWeeks(records) {
  if (!records.length) return [];
  const map = new Map();
  for (const r of records) {
    const d = parseIsoLocal(r.date);
    if (!d) continue;
    const ws = isoDate(startOfWeekMonday(d));
    if (!map.has(ws)) map.set(ws, { c: 0, m: 0 });
    const bucket = map.get(ws);
    const v = Number(r.price);
    if (!Number.isFinite(v)) continue;
    if (String(r.person || "").toLowerCase() === "m") bucket.m += v;
    else bucket.c += v;
  }
  // fill contiguous weeks
  const keys = [...map.keys()].sort();
  const start = parseIsoLocal(keys[0]);
  const end = parseIsoLocal(keys[keys.length - 1]);
  const result = [];
  let cur = new Date(start);
  while (cur <= end) {
    const key = isoDate(cur);
    const { c, m } = map.get(key) || { c: 0, m: 0 };
    result.push({ label: fmtWeekLabel(cur), cVal: c, mVal: m });
    cur = addDays(cur, 7);
  }
  return result;
}

function buildDiningWeeks(records) {
  if (!records.length) return [];
  const map = new Map();
  for (const r of records) {
    const d = parseIsoLocal(r.date);
    if (!d) continue;
    const ws = isoDate(startOfWeekMonday(d));
    const v = Number(r.amount);
    if (!Number.isFinite(v)) continue;
    map.set(ws, (map.get(ws) || 0) + v);
  }
  const keys = [...map.keys()].sort();
  const start = parseIsoLocal(keys[0]);
  const end = parseIsoLocal(keys[keys.length - 1]);
  const result = [];
  let cur = new Date(start);
  while (cur <= end) {
    const key = isoDate(cur);
    result.push({ label: fmtWeekLabel(cur), val: map.get(key) || 0 });
    cur = addDays(cur, 7);
  }
  return result;
}

// ─── Overall component ────────────────────────────────────────────────────────

export default function Overall() {
  const [groceries, setGroceries] = useState([]);
  const [dining, setDining] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.allSettled([
      fetchJson(`${API_BASE}/api/purchases/groceries`),
      fetchJson(`${API_BASE}/api/purchases/`),
    ]).then(([g, d]) => {
      if (!alive) return;
      setGroceries(g.status === "fulfilled" && Array.isArray(g.value) ? g.value : []);
      setDining(d.status === "fulfilled" && Array.isArray(d.value) ? d.value : []);
      if (g.status === "rejected" && d.status === "rejected")
        setErr("could not load data — check backend");
      setLoading(false);
    });
    return () => { alive = false; };
  }, []);

  // ── grocery charts ──────────────────────────────────────────────────────────

  const groceryWeeks = useMemo(() => buildGroceryWeeks(groceries), [groceries]);

  const groceryCategoryPie = useMemo(() => {
    const m = new Map();
    for (const r of groceries) {
      const k = String(r.food_type || "").trim() || "other";
      const v = Number(r.price);
      if (!Number.isFinite(v)) continue;
      m.set(k, (m.get(k) || 0) + v);
    }
    return [...m.entries()]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);
  }, [groceries]);

  const groceryTotal = useMemo(
    () => groceries.reduce((s, r) => s + (Number.isFinite(Number(r.price)) ? Number(r.price) : 0), 0),
    [groceries]
  );
  const groceryTotalC = useMemo(
    () => groceries
      .filter(r => String(r.person || "").toLowerCase() !== "m")
      .reduce((s, r) => s + (Number.isFinite(Number(r.price)) ? Number(r.price) : 0), 0),
    [groceries]
  );

  // ── dining charts ───────────────────────────────────────────────────────────

  const diningWeeks = useMemo(() => buildDiningWeeks(dining), [dining]);

  const diningItemsPie = useMemo(() => {
    const m = new Map();
    for (const r of dining) {
      // items field can be comma-separated; aggregate each item separately
      const parts = String(r.items || "").split(",").map(s => s.trim()).filter(Boolean);
      const v = Number(r.amount);
      if (!Number.isFinite(v)) continue;
      const perItem = parts.length ? v / parts.length : v;
      const keys = parts.length ? parts : ["(other)"];
      for (const k of keys) m.set(k, (m.get(k) || 0) + perItem);
    }
    return [...m.entries()]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 12); // cap at 12 slices to keep pie readable
  }, [dining]);

  const diningTotal = useMemo(
    () => dining.reduce((s, r) => s + (Number.isFinite(Number(r.amount)) ? Number(r.amount) : 0), 0),
    [dining]
  );

  return (
    <div className="h-full flex flex-col gap-3 overflow-hidden">
      {/* header */}
      <div className="flex items-center gap-6 shrink-0">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
          Spending — Overall
        </h2>
        {loading && <span className="text-sm text-gray-500 dark:text-gray-400">loading…</span>}
        {err && <span className="text-sm text-red-600 dark:text-red-400">{err}</span>}
      </div>

      {/* row 1: groceries */}
      <div className="grid grid-cols-2 gap-3 flex-1 min-h-0">
        <div className="bg-white dark:bg-gray-800 rounded shadow p-3 flex flex-col min-h-0">
          <div className="shrink-0 mb-1">
            <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">Groceries — weekly spend</div>
            <div className="text-xs text-gray-500 dark:text-gray-400">teal = person c · blue = person m stacked · total (c): {money(groceryTotalC)}</div>
          </div>
          <div className="flex-1 min-h-0 flex items-center">
            {groceryWeeks.length > 0
              ? <StackedAreaChart weeks={groceryWeeks} />
              : !loading && <div className="text-sm text-gray-500 dark:text-gray-400">no data</div>}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded shadow p-3 flex flex-col min-h-0">
          <div className="shrink-0 mb-1">
            <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">Groceries — by category (all time)</div>
            <div className="text-xs text-gray-500 dark:text-gray-400">by food_type · all persons · total: {money(groceryTotal)}</div>
          </div>
          <div className="flex-1 min-h-0 flex items-center">
            {groceryCategoryPie.length > 0
              ? <PieChart slices={groceryCategoryPie} label="grocery spending by category" />
              : !loading && <div className="text-sm text-gray-500 dark:text-gray-400">no data</div>}
          </div>
        </div>

        {/* row 2: dining dollars */}
        <div className="bg-white dark:bg-gray-800 rounded shadow p-3 flex flex-col min-h-0">
          <div className="shrink-0 mb-1">
            <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">Dining Dollars — weekly spend</div>
            <div className="text-xs text-gray-500 dark:text-gray-400">total all time: {money(diningTotal)}</div>
          </div>
          <div className="flex-1 min-h-0 flex items-center">
            {diningWeeks.length > 0
              ? <LineChart weeks={diningWeeks} color="#F47C74" />
              : !loading && <div className="text-sm text-gray-500 dark:text-gray-400">no data</div>}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded shadow p-3 flex flex-col min-h-0">
          <div className="shrink-0 mb-1">
            <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">Dining Dollars — by item (all time)</div>
            <div className="text-xs text-gray-500 dark:text-gray-400">by items field · top 12</div>
          </div>
          <div className="flex-1 min-h-0 flex items-center">
            {diningItemsPie.length > 0
              ? <PieChart slices={diningItemsPie} label="dining dollars by item" />
              : !loading && <div className="text-sm text-gray-500 dark:text-gray-400">no data</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
