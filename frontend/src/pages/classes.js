// Single source of truth for classes. Assignments store the class name in `course`;
// the term is looked up here, so existing rows need no migration.
// Tailwind class strings must stay literal so the JIT scanner picks them up.

export const CURRENT_TERM = "fall 2026";

// Newest term first; classes within a term in rainbow order.
const CLASS_DEFS = [
  { name: "Pen Testing",        term: "fall 2026",   dot: "bg-red-500",     border: "border-red-400 dark:border-red-600",         label: "text-red-700 dark:text-red-300",         bgStrong: "bg-red-200 dark:bg-red-900/70",         bgFaint: "bg-red-200/45 dark:bg-red-900/40",         tone: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200",                 headerBorder: "border-red-300 dark:border-red-700" },
  { name: "Data Visualization", term: "fall 2026",   dot: "bg-yellow-500",  border: "border-yellow-400 dark:border-yellow-600",   label: "text-yellow-700 dark:text-yellow-300",   bgStrong: "bg-yellow-200 dark:bg-yellow-900/70",   bgFaint: "bg-yellow-200/45 dark:bg-yellow-900/40",   tone: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200",     headerBorder: "border-yellow-300 dark:border-yellow-700" },
  { name: "AI Agents",          term: "fall 2026",   dot: "bg-emerald-500", border: "border-emerald-400 dark:border-emerald-600", label: "text-emerald-700 dark:text-emerald-300", bgStrong: "bg-emerald-200 dark:bg-emerald-900/70", bgFaint: "bg-emerald-200/45 dark:bg-emerald-900/40", tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200", headerBorder: "border-emerald-300 dark:border-emerald-700" },
  { name: "Stats",              term: "fall 2026",   dot: "bg-sky-500",     border: "border-sky-400 dark:border-sky-600",         label: "text-sky-700 dark:text-sky-300",         bgStrong: "bg-sky-200 dark:bg-sky-900/70",         bgFaint: "bg-sky-200/45 dark:bg-sky-900/40",         tone: "bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-200",                 headerBorder: "border-sky-300 dark:border-sky-700" },
  { name: "Applied ML",         term: "fall 2026",   dot: "bg-fuchsia-500", border: "border-fuchsia-400 dark:border-fuchsia-600", label: "text-fuchsia-700 dark:text-fuchsia-300", bgStrong: "bg-fuchsia-200 dark:bg-fuchsia-900/70", bgFaint: "bg-fuchsia-200/45 dark:bg-fuchsia-900/40", tone: "bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900/30 dark:text-fuchsia-200", headerBorder: "border-fuchsia-300 dark:border-fuchsia-700" },

  { name: "AI/ML",              term: "spring 2025", dot: "bg-pink-500",    border: "border-pink-400 dark:border-pink-600",       label: "text-pink-700 dark:text-pink-300",       bgStrong: "bg-pink-200 dark:bg-pink-900/70",       bgFaint: "bg-pink-200/45 dark:bg-pink-900/40",       tone: "bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-200",             headerBorder: "border-pink-300 dark:border-pink-700" },
  { name: "Principles",         term: "spring 2025", dot: "bg-orange-500",  border: "border-orange-400 dark:border-orange-600",   label: "text-orange-700 dark:text-orange-300",   bgStrong: "bg-orange-200 dark:bg-orange-900/70",   bgFaint: "bg-orange-200/45 dark:bg-orange-900/40",   tone: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-200",     headerBorder: "border-orange-300 dark:border-orange-700" },
  { name: "Computer org",       term: "spring 2025", dot: "bg-lime-500",    border: "border-lime-400 dark:border-lime-600",       label: "text-lime-700 dark:text-lime-300",       bgStrong: "bg-lime-200 dark:bg-lime-900/70",       bgFaint: "bg-lime-200/45 dark:bg-lime-900/40",       tone: "bg-lime-100 text-lime-800 dark:bg-lime-900/30 dark:text-lime-200",             headerBorder: "border-lime-300 dark:border-lime-700" },
  { name: "Software dev",       term: "spring 2025", dot: "bg-teal-500",    border: "border-teal-400 dark:border-teal-600",       label: "text-teal-700 dark:text-teal-300",       bgStrong: "bg-teal-200 dark:bg-teal-900/70",       bgFaint: "bg-teal-200/45 dark:bg-teal-900/40",       tone: "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-200",             headerBorder: "border-teal-300 dark:border-teal-700" },
  { name: "Data mining",        term: "spring 2025", dot: "bg-violet-500",  border: "border-violet-400 dark:border-violet-600",   label: "text-violet-700 dark:text-violet-300",   bgStrong: "bg-violet-200 dark:bg-violet-900/70",   bgFaint: "bg-violet-200/45 dark:bg-violet-900/40",   tone: "bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-200",     headerBorder: "border-violet-300 dark:border-violet-700" },
];

export const ALL_CLASSES = CLASS_DEFS.map((c) => c.name);

// Classes in the current term — the default set for forms and new todo lists.
export const CLASSES = CLASS_DEFS.filter((c) => c.term === CURRENT_TERM).map((c) => c.name);

const SEASON_ORDER = { winter: 0, spring: 1, summer: 2, fall: 3 };

function termKey(term) {
  const [season, year] = term.split(" ");
  return Number(year) * 4 + (SEASON_ORDER[season] ?? 0);
}

// Oldest first
export const TERMS = [...new Set(CLASS_DEFS.map((c) => c.term))].sort((a, b) => termKey(a) - termKey(b));

// "fall 2026" → "Fall 2026"
export function formatTerm(term) {
  return term.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export const CLASS_BY_NAME = Object.fromEntries(CLASS_DEFS.map((c) => [c.name, c]));

export function classTerm(name) {
  return CLASS_BY_NAME[name]?.term ?? null;
}

export function classTone(name) {
  return CLASS_BY_NAME[name]?.tone || "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
}

export function classHeaderBorder(name) {
  return CLASS_BY_NAME[name]?.headerBorder || "border-gray-200 dark:border-gray-700";
}

// Current-term classes, plus older-term classes that still have unfinished work.
export function activeClasses(assignments) {
  const pending = new Set((assignments || []).filter((a) => a.status !== "done").map((a) => a.class));
  return CLASS_DEFS.filter((c) => c.term === CURRENT_TERM || pending.has(c.name)).map((c) => c.name);
}

// Newest term first, for dropdowns
export const CLASS_GROUPS = [...TERMS].reverse().map((term) => ({
  term,
  classes: CLASS_DEFS.filter((c) => c.term === term).map((c) => c.name),
}));
