import { useEffect, useMemo, useRef, useState } from "react";

const API_BASE = "http://localhost:5500";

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

function HoverDot({ x, y, label, color, onHover, onLeave }) {
  return (
    <g onMouseEnter={() => onHover({ x, y, label })} onMouseLeave={onLeave}>
      <circle cx={x} cy={y} r="6" fill={color} opacity="0" />
      <circle cx={x} cy={y} r="3" fill={color} />
    </g>
  );
}

function HoverLabel({ hover, width }) {
  if (!hover) return null;
  const boxWidth = Math.min(Math.max(hover.label.length * 6.2 + 12, 66), 132);
  const boxHeight = 22;
  const x = Math.max(6, Math.min(hover.x - boxWidth / 2, width - boxWidth - 6));
  const y = Math.max(6, hover.y - 30);

  return (
    <g pointerEvents="none">
      <rect x={x} y={y} width={boxWidth} height={boxHeight} rx="6" fill="#111827" opacity="0.96" />
      <text x={x + boxWidth / 2} y={y + 15} textAnchor="middle" fontSize="11" fill="#F9FAFB">
        {hover.label}
      </text>
    </g>
  );
}

function useMeasuredWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!ref.current) return undefined;
    const el = ref.current;
    const update = () => setWidth(el.clientWidth || 0);
    update();

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, width];
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`request failed (${res.status})`);
  return res.json();
}

const PALETTE = [
  "#3BC0C7", "#F47C74", "#79A7F2", "#F24E3D", "#F3B21A",
  "#2DBE6C", "#7C56D8", "#FF8A3D", "#5AC8FA", "#A3A3A3",
];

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
  // Keep labels inside the viewBox so the chart scales down cleanly on narrower screens.
  const w = 360, h = 300, cx = 180, cy = 148, r = 82;
  const total = slices.reduce((s, x) => s + x.value, 0);
  if (!total)
    return null;

  let a = -Math.PI / 2;
  const arcs = slices.map((s, i) => {
    const frac = s.value / total;
    const a0 = a, a1 = a + frac * Math.PI * 2;
    a = a1;
    const mid = (a0 + a1) / 2;
    const lR0 = r - 4;
    const lR1 = r + 40;
    const p0 = polarToCartesian(cx, cy, lR0, mid);
    const p1raw = polarToCartesian(cx, cy, lR1, mid);
    const right = Math.cos(mid) >= 0;
    return {
      key: `${s.label}-${i}`,
      label: s.label,
      color: PALETTE[i % PALETTE.length],
      d: arcPath(cx, cy, r, a0, a1),
      p0,
      p1: { x: p1raw.x, y: clamp(p1raw.y, 18, h - 18) },
      anchorX: right ? w - 12 : 12,
      right,
    };
  });

  const minGap = 18;
  const adjustY = (items) => {
    const sorted = [...items].sort((a, b) => a.p1.y - b.p1.y);
    let last = 18 - minGap;
    for (const it of sorted) { it.p1.y = Math.max(it.p1.y, last + minGap); last = it.p1.y; }
    for (let i = sorted.length - 1; i >= 0; i--) {
      if (sorted[i].p1.y > h - 18) sorted[i].p1.y = h - 18;
      if (i > 0 && sorted[i - 1].p1.y > sorted[i].p1.y - minGap)
        sorted[i - 1].p1.y = sorted[i].p1.y - minGap;
    }
  };
  adjustY(arcs.filter(a => !a.right));
  adjustY(arcs.filter(a => a.right));

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-[360px] h-[300px] flex-shrink-0"
      preserveAspectRatio="xMidYMid meet"
      aria-label={label}
    >
      {arcs.map(x => <path key={x.key} d={x.d} fill={x.color} />)}
      {arcs.map(x => (
        <g key={`${x.key}-lbl`}>
          <circle cx={x.p0.x} cy={x.p0.y} r="2" fill="#9CA3AF" />
          <polyline
            points={`${x.p0.x},${x.p0.y} ${x.p1.x},${x.p1.y} ${x.anchorX},${x.p1.y}`}
            fill="none" stroke="#9CA3AF" strokeWidth="1"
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
        </g>
      ))}
    </svg>
  );
}

function StackedAreaChart({ weeks }) {
  const [hover, setHover] = useState(null);
  const [frameRef, frameWidth] = useMeasuredWidth();
  if (!weeks.length)
    return null;

  const W = Math.max(frameWidth, 320);
  const H = 260;
  const pad = { top: 18, right: 40, bottom: 22, left: 52 };
  const iW = W - pad.left - pad.right;
  const iH = H - pad.top - pad.bottom;

  const maxVal = Math.max(...weeks.map(w => w.cVal + w.mVal), 1);
  const yTicks = 4;

  const scaleX = (i) => pad.left + (i / Math.max(weeks.length - 1, 1)) * iW;
  const scaleY = (v) => pad.top + iH - (v / maxVal) * iH;

  const cPoints = weeks.map((w, i) => [scaleX(i), scaleY(w.cVal)]);
  const stackPoints = weeks.map((w, i) => [scaleX(i), scaleY(w.cVal + w.mVal)]);
  const polyLine = (pts) => pts.map(p => p.join(",")).join(" ");
  const areaPath = (topPts, bottomPts) => {
    const top = topPts.map(p => p.join(",")).join(" ");
    const bottomRev = [...bottomPts].reverse().map(p => p.join(",")).join(" ");
    return `M ${top} L ${bottomRev} Z`;
  };
  const baselinePoints = weeks.map((_, i) => [scaleX(i), pad.top + iH]);
  const yLabels = Array.from({ length: yTicks + 1 }, (_, i) => {
    const v = (maxVal * i) / yTicks;
    return { v, y: scaleY(v) };
  });
  const step = weeks.length > 10 ? Math.ceil(weeks.length / 8) : 1;

  return (
    <div ref={frameRef} className="w-full h-[260px]">
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full h-[260px]"
        preserveAspectRatio="none"
        aria-label="grocery spending by week"
        onMouseLeave={() => setHover(null)}
      >
      {yLabels.map(({ v, y }) => (
        <g key={v}>
          <line x1={pad.left} x2={pad.left + iW} y1={y} y2={y}
            stroke="#374151" strokeWidth="0.75" strokeDasharray="3,3" />
          <text x={pad.left - 5} y={y + 4} textAnchor="end" fontSize="13" fill="#9CA3AF">
            ${v.toFixed(0)}
          </text>
        </g>
      ))}
      {weeks.some(w => w.mVal > 0) && (
        <path d={areaPath(stackPoints, cPoints)} fill="#79A7F2" opacity="0.55" />
      )}
      <path d={areaPath(cPoints, baselinePoints)} fill="#3BC0C7" opacity="0.55" />
      {weeks.some(w => w.mVal > 0) && (
        <polyline points={polyLine(stackPoints)} fill="none" stroke="#79A7F2" strokeWidth="1.5" />
      )}
      <polyline points={polyLine(cPoints)} fill="none" stroke="#3BC0C7" strokeWidth="1.5" />
      {cPoints.map(([x, y], i) => (
        <HoverDot
          key={`c-${i}`}
          x={x}
          y={y}
          color="#3BC0C7"
          label={`${weeks[i].label}: ${money(weeks[i].cVal)} (c)`}
          onHover={setHover}
          onLeave={() => setHover(null)}
        />
      ))}
      {weeks.some(w => w.mVal > 0) && stackPoints.map(([x, y], i) => (
        <HoverDot
          key={`m-${i}`}
          x={x}
          y={y}
          color="#79A7F2"
          label={`${weeks[i].label}: ${money(weeks[i].mVal)} (m)`}
          onHover={setHover}
          onLeave={() => setHover(null)}
        />
      ))}
      {weeks.map((w, i) => {
        if (i % step !== 0) return null;
        return (
          <text key={i} x={scaleX(i)} y={H - 2} textAnchor="middle" fontSize="13" fill="#9CA3AF">
            {w.label}
          </text>
        );
      })}
      <rect x={W - pad.right - 118} y={pad.top - 1} width="9" height="9" fill="#3BC0C7" opacity="0.8" rx="2" />
      <text x={W - pad.right - 104} y={pad.top + 7} fontSize="13" fill="#E5E7EB">person c</text>
      <rect x={W - pad.right - 46} y={pad.top - 1} width="9" height="9" fill="#79A7F2" opacity="0.8" rx="2" />
      <text x={W - pad.right - 32} y={pad.top + 7} fontSize="13" fill="#E5E7EB">person m</text>
        <HoverLabel hover={hover} width={W} />
      </svg>
    </div>
  );
}

function LineChart({ weeks, color = "#F47C74" }) {
  const [hover, setHover] = useState(null);
  const [frameRef, frameWidth] = useMeasuredWidth();
  if (!weeks.length)
    return null;

  const W = Math.max(frameWidth, 320);
  const H = 260;
  const pad = { top: 18, right: 40, bottom: 22, left: 52 };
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
  return (
    <div ref={frameRef} className="w-full h-[260px]">
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full h-[260px]"
        preserveAspectRatio="none"
        aria-label="dining spending by week"
        onMouseLeave={() => setHover(null)}
      >
      {yLabels.map(({ v, y }) => (
        <g key={v}>
          <line x1={pad.left} x2={pad.left + iW} y1={y} y2={y}
            stroke="#374151" strokeWidth="0.75" strokeDasharray="3,3" />
          <text x={pad.left - 5} y={y + 4} textAnchor="end" fontSize="13" fill="#9CA3AF">
            ${v.toFixed(0)}
          </text>
        </g>
      ))}
      <polyline points={pts.map(p => p.join(",")).join(" ")} fill="none" stroke={color} strokeWidth="2" />
      {pts.map(([x, y], i) => (
        <HoverDot
          key={i}
          x={x}
          y={y}
          color={color}
          label={`${weeks[i].label}: ${money(weeks[i].val)}`}
          onHover={setHover}
          onLeave={() => setHover(null)}
        />
      ))}
      {weeks.map((w, i) => {
        if (i % step !== 0) return null;
        return (
          <text key={i} x={scaleX(i)} y={H - 2} textAnchor="middle" fontSize="13" fill="#9CA3AF">
            {w.label}
          </text>
        );
      })}
        <HoverLabel hover={hover} width={W} />
      </svg>
    </div>
  );
}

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

function GraphSkeleton({ className = "" }) {
  return (
    <div className={`w-full h-full min-h-[220px] rounded bg-gray-100 dark:bg-gray-700/40 animate-pulse ${className}`} />
  );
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
        setErr("could not load data, check backend");
      setLoading(false);
    });
    return () => { alive = false; };
  }, []);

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

  const diningWeeks = useMemo(() => buildDiningWeeks(dining), [dining]);

  const diningItemsPie = useMemo(() => {
    const m = new Map();
    for (const r of dining) {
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
      .slice(0, 12);
  }, [dining]);

  const diningTotal = useMemo(
    () => dining.reduce((s, r) => s + (Number.isFinite(Number(r.amount)) ? Number(r.amount) : 0), 0),
    [dining]
  );

  return (
    <div className="h-full flex flex-col gap-3 overflow-hidden">
      <div className="flex items-center gap-6 shrink-0">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
          Overall Spending 
        </h2>
        {loading && <span className="text-sm text-gray-500 dark:text-gray-400">loading…</span>}
        {err && <span className="text-sm text-red-600 dark:text-red-400">{err}</span>}
      </div>

      <div className="grid grid-rows-2 gap-3 flex-1 min-h-0" style={{ gridTemplateColumns: "minmax(0, 1fr) 384px" }}>
        {/* row 1 left: groceries area chart */}
        <div className="min-w-0 bg-white dark:bg-gray-800 rounded shadow p-3 flex flex-col overflow-hidden">
          <div className="shrink-0 mb-1">
            <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">Groceries</div>
          </div>
          <div className={`flex-1 min-h-0 flex items-center ${loading || groceryWeeks.length > 0 ? "min-h-[220px]" : ""}`}>
            {loading
              ? <GraphSkeleton />
              : groceryWeeks.length > 0
                ? <StackedAreaChart weeks={groceryWeeks} />
                : <div className="text-sm text-gray-500 dark:text-gray-400">no data</div>}
          </div>
        </div>

        {/* row 1 right: groceries pie */}
        <div className="min-w-0 bg-white dark:bg-gray-800 rounded shadow p-3 flex flex-col overflow-hidden">
          <div className="shrink-0 mb-1">
            <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">Groceries by category</div>
          </div>
          <div className={`flex-1 min-h-0 overflow-hidden flex items-start justify-center ${loading || groceryCategoryPie.length > 0 ? "min-h-[300px]" : ""}`}>
            {loading
              ? <GraphSkeleton className="min-h-[300px] w-[360px]" />
              : groceryCategoryPie.length > 0
                ? <PieChart slices={groceryCategoryPie} label="grocery spending by category" />
                : <div className="text-sm text-gray-500 dark:text-gray-400">no data</div>}
          </div>
        </div>

        {/* row 2 left: dining line chart */}
        <div className="min-w-0 bg-white dark:bg-gray-800 rounded shadow p-3 flex flex-col overflow-hidden">
          <div className="shrink-0 mb-1">
            <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">Dining Dollars</div>
          </div>
          <div className={`flex-1 min-h-0 flex items-center ${loading || diningWeeks.length > 0 ? "min-h-[220px]" : ""}`}>
            {loading
              ? <GraphSkeleton />
              : diningWeeks.length > 0
                ? <LineChart weeks={diningWeeks} color="#F47C74" />
                : <div className="text-sm text-gray-500 dark:text-gray-400">no data</div>}
          </div>
        </div>

        {/* row 2 right: dining pie */}
        <div className="min-w-0 bg-white dark:bg-gray-800 rounded shadow p-3 flex flex-col overflow-hidden">
          <div className="shrink-0 mb-1">
            <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">Dining Dollars by item</div>
          </div>
          <div className={`flex-1 min-h-0 overflow-hidden flex items-start justify-center ${loading || diningItemsPie.length > 0 ? "min-h-[300px]" : ""}`}>
            {loading
              ? <GraphSkeleton className="min-h-[300px] w-[360px]" />
              : diningItemsPie.length > 0
                ? <PieChart slices={diningItemsPie} label="dining dollars by item" />
                : <div className="text-sm text-gray-500 dark:text-gray-400">no data</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
