import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

const CLASSES = ["AI/ML", "Principles", "Computer org", "Software dev", "Data mining"];
const STATUSES = ["not started", "just started", "almost done", "done"];
const LENGTHS = ["short", "medium", "long"];

function getNextStatus(status) {
  const currentIndex = STATUSES.indexOf(status);
  if (currentIndex === -1 || currentIndex >= STATUSES.length - 1) return null;
  return STATUSES[currentIndex + 1];
}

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

// 28 days starting from the given Sunday
function getMonthGrid(gridStart) {
  const days = [];
  const cur = new Date(gridStart);
  for (let i = 0; i < 28; i++) {
    days.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return days;
}

function getWeekStart(date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - start.getDay());
  return start;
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
const DRAG_CLS = "text-gray-300 dark:text-gray-600 text-xs flex-shrink-0 cursor-grab active:cursor-grabbing select-none";
const ROW_CLS = "flex items-center gap-1.5 group min-w-0";
const DEL_BTN = "text-gray-400 dark:text-gray-600 hover:text-red-400 dark:hover:text-red-400 text-xs flex-shrink-0 opacity-0 group-hover:opacity-100 leading-none";

function useDrag(list, onReorder) {
  const [dragIdx, setDragIdx] = useState(null);
  const overIdx = useRef(null);
  return {
    dragIdx,
    getProps: (i) => ({
      draggable: true,
      onDragStart: () => setDragIdx(i),
      onDragOver: (e) => { e.preventDefault(); overIdx.current = i; },
      onDrop: () => {
        if (dragIdx !== null && overIdx.current !== null && dragIdx !== overIdx.current) {
          const reordered = [...list];
          const [moved] = reordered.splice(dragIdx, 1);
          reordered.splice(overIdx.current, 0, moved);
          onReorder(reordered);
        }
        setDragIdx(null);
        overIdx.current = null;
      },
      onDragEnd: () => {
        setDragIdx(null);
        overIdx.current = null;
      },
    }),
  };
}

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

function SubtaskTree({ subtasks, level = 0 }) {
  if (!Array.isArray(subtasks) || subtasks.length === 0) return null;

  return (
    <div className={level > 0 ? "mt-1 ml-4 space-y-1 border-l border-gray-100 dark:border-gray-800 pl-2" : "space-y-1"}>
      {subtasks.map((subtask) => {
        const children = Array.isArray(subtask.children) ? subtask.children : [];
        const isDone = Boolean(subtask.done);

        return (
          <div key={subtask.id || `${subtask.text}_${level}`} className="space-y-1">
            <div className="flex items-start gap-2">
              <span
                className={[
                  "self-center inline-block w-1.5 h-1.5 rounded-full flex-shrink-0",
                  isDone ? "bg-gray-300 dark:bg-gray-600" : "bg-gray-500 dark:bg-gray-400",
                ].join(" ")}
              />
              <span
                className={[
                  "text-sm leading-snug",
                  isDone
                    ? "text-gray-400 dark:text-gray-500 line-through"
                    : "text-gray-600 dark:text-gray-300",
                ].join(" ")}
              >
                {subtask.text || "(untitled subtask)"}
              </span>
            </div>
            {!isDone ? <SubtaskTree subtasks={children} level={level + 1} /> : null}
          </div>
        );
      })}
    </div>
  );
}

function EditableTaskTree({ subtasks, assignmentId, onUpdate, level = 0, taskIdPath = [] }) {
  const [editingId, setEditingId] = useState(null);
  const [draftText, setDraftText] = useState("");

  if (!Array.isArray(subtasks) || subtasks.length === 0) return null;

  const updateTaskText = (path, text, list = subtasks, depth = 0) =>
    list.map((task) => {
      if (task.id !== path[depth]) return task;
      if (depth === path.length - 1) return { ...task, text };
      return {
        ...task,
        children: updateTaskText(path, text, task.children || [], depth + 1),
      };
    });

  const updateTaskDone = (path, done, list = subtasks, depth = 0) =>
    list.map((task) => {
      if (task.id !== path[depth]) return task;
      if (depth === path.length - 1) return { ...task, done };
      return {
        ...task,
        children: updateTaskDone(path, done, task.children || [], depth + 1),
      };
    });

  const commitRename = (path) => {
    const text = draftText.trim();
    setEditingId(null);
    setDraftText("");
    if (!text) return;
    onUpdate(assignmentId, { subtasks: updateTaskText(path, text) });
  };

  return (
    <div className={level > 0 ? "mt-1 ml-4 space-y-1 border-l border-gray-100 dark:border-gray-800 pl-2" : "space-y-1"}>
      {subtasks.map((subtask) => {
        const children = Array.isArray(subtask.children) ? subtask.children : [];
        const isDone = Boolean(subtask.done);
        const path = [...taskIdPath, subtask.id];
        const pathKey = path.join(">");

        return (
          <div key={subtask.id || `${subtask.text}_${level}`} className="space-y-1">
            <div className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={isDone}
                onChange={(e) => onUpdate(assignmentId, { subtasks: updateTaskDone(path, e.target.checked) })}
                className="mt-0.5 w-3 h-3 flex-shrink-0 accent-gray-600 dark:accent-gray-400 cursor-pointer"
              />
              {editingId === pathKey ? (
                <input
                  autoFocus
                  className="flex-1 min-w-0 text-sm leading-snug border border-gray-300 dark:border-gray-600 rounded px-1 py-0.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  onBlur={() => commitRename(path)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commitRename(path);
                    }
                    if (e.key === "Escape") {
                      setEditingId(null);
                      setDraftText("");
                    }
                  }}
                />
              ) : (
                <span
                  className={[
                    "text-sm leading-snug cursor-text",
                    isDone
                      ? "text-gray-400 dark:text-gray-500 line-through"
                      : "text-gray-600 dark:text-gray-300",
                  ].join(" ")}
                  onDoubleClick={() => {
                    setEditingId(pathKey);
                    setDraftText(subtask.text || "");
                  }}
                >
                  {subtask.text || "(untitled subtask)"}
                </span>
              )}
            </div>
            {!isDone ? (
              <EditableTaskTree
                subtasks={children}
                assignmentId={assignmentId}
                onUpdate={onUpdate}
                level={level + 1}
                taskIdPath={path}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function TaskEditor({ subtasks, onChange }) {
  const tasks = Array.isArray(subtasks) ? subtasks : [];

  const updateTasks = (next) => onChange(next);

  const updateTask = (taskId, updater) =>
    updateTasks(tasks.map((task) => (task.id === taskId ? updater(task) : task)));

  const updateChild = (taskId, childId, updater) =>
    updateTask(taskId, (task) => ({
      ...task,
      children: (task.children || []).map((child) => (child.id === childId ? updater(child) : child)),
    }));

  const addTask = () => {
    updateTasks([
      ...tasks,
      { id: `task_${Date.now()}`, text: "", done: false, children: [] },
    ]);
  };

  const addChild = (taskId) => {
    updateTask(taskId, (task) => ({
      ...task,
      children: [
        ...(task.children || []),
        { id: `child_${Date.now()}`, text: "", done: false },
      ],
    }));
  };

  return (
    <div className="space-y-2">
      {tasks.map((task) => (
        <div key={task.id} className="space-y-1.5 rounded border border-gray-100 dark:border-gray-800 p-2">
          <div className="flex items-start gap-2">
            <input
              type="checkbox"
              checked={Boolean(task.done)}
              onChange={(e) => updateTask(task.id, (current) => ({ ...current, done: e.target.checked }))}
              className="mt-1 h-3 w-3 flex-shrink-0 accent-gray-600 dark:accent-gray-400"
            />
            <input
              className={INPUT_CLS + " flex-1"}
              value={task.text || ""}
              onChange={(e) => updateTask(task.id, (current) => ({ ...current, text: e.target.value }))}
              placeholder="task"
            />
            <button
              type="button"
              onClick={() => updateTasks(tasks.filter((current) => current.id !== task.id))}
              className="text-xs px-1.5 py-1 rounded border border-red-200 dark:border-red-800 text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
            >
              delete
            </button>
          </div>

          {(task.children || []).length > 0 ? (
            <div className="ml-5 space-y-1.5 border-l border-gray-100 dark:border-gray-800 pl-2">
              {(task.children || []).map((child) => (
                <div key={child.id} className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(child.done)}
                    onChange={(e) => updateChild(task.id, child.id, (current) => ({ ...current, done: e.target.checked }))}
                    className="mt-1 h-3 w-3 flex-shrink-0 accent-gray-600 dark:accent-gray-400"
                  />
                  <input
                    className={INPUT_CLS + " flex-1"}
                    value={child.text || ""}
                    onChange={(e) => updateChild(task.id, child.id, (current) => ({ ...current, text: e.target.value }))}
                    placeholder="subtask"
                  />
                  <button
                    type="button"
                    onClick={() => updateTask(task.id, (current) => ({
                      ...current,
                      children: (current.children || []).filter((entry) => entry.id !== child.id),
                    }))}
                    className="text-xs px-1.5 py-1 rounded border border-red-200 dark:border-red-800 text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                  >
                    delete
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          <div className="ml-5">
            <button
              type="button"
              onClick={() => addChild(task.id)}
              className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400"
            >
              add subtask
            </button>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={addTask}
        className="text-xs px-2 py-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400"
      >
        add task
      </button>
    </div>
  );
}

function CalendarTaskItem({
  subtask,
  onToggle,
  onDelete,
  onToggleChild,
  onDeleteChild,
  onAddChild,
  onReorderChildren,
  onRename,
  onRenameChild,
  editing,
  dragHandleProps,
  isDragging,
}) {
  const [newChildText, setNewChildText] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [editingChildId, setEditingChildId] = useState(null);
  const [childNameDraft, setChildNameDraft] = useState("");
  const children = subtask.children || [];
  const childDrag = useDrag(children, (reordered) => onReorderChildren(subtask.id, reordered));

  const addChild = () => {
    const text = newChildText.trim();
    if (!text) return;
    onAddChild(subtask.id, text);
    setNewChildText("");
  };

  const commitRename = () => {
    const text = nameDraft.trim();
    if (text) onRename(subtask.id, text);
    setEditingName(false);
  };

  const commitChildRename = (childId) => {
    const text = childNameDraft.trim();
    if (text) onRenameChild(subtask.id, childId, text);
    setEditingChildId(null);
  };

  return (
    <div className={isDragging ? "opacity-40" : ""}>
      <div className={ROW_CLS} {...(editingName ? {} : dragHandleProps)}>
        {editing && <span className={DRAG_CLS}>⠿</span>}
        <input
          type="checkbox"
          checked={subtask.done}
          onChange={onToggle}
          className="w-3 h-3 flex-shrink-0 accent-gray-600 dark:accent-gray-400 cursor-pointer"
        />
        {editingName ? (
          <input
            autoFocus
            className="text-xs flex-1 min-w-0 border border-gray-300 dark:border-gray-600 rounded px-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); commitRename(); }
              if (e.key === "Escape") setEditingName(false);
            }}
          />
        ) : (
          <span
            className={`text-xs flex-1 min-w-0 ${subtask.done ? "line-through text-gray-400 dark:text-gray-600" : "text-gray-700 dark:text-gray-300"} ${editing ? "cursor-text" : ""}`}
            onDoubleClick={editing ? () => { setNameDraft(subtask.text); setEditingName(true); } : undefined}
          >
            {subtask.text}
          </span>
        )}
        {editing && !editingName && <button type="button" onClick={onDelete} className={DEL_BTN}>×</button>}
      </div>

      {!subtask.done && (children.length > 0 || editing) && (
        <div className="ml-5 mt-0.5 space-y-0.5 border-l border-gray-100 dark:border-gray-800 pl-2">
          {children.map((child, i) => (
            <div
              key={child.id}
              className={`${ROW_CLS} ${childDrag.dragIdx === i ? "opacity-40" : ""}`}
              {...(editing && editingChildId !== child.id ? childDrag.getProps(i) : {})}
            >
              {editing && <span className={DRAG_CLS}>⠿</span>}
              <input
                type="checkbox"
                checked={child.done}
                onChange={() => onToggleChild(subtask.id, child.id)}
                className="w-3 h-3 flex-shrink-0 accent-gray-600 dark:accent-gray-400 cursor-pointer"
              />
              {editingChildId === child.id ? (
                <input
                  autoFocus
                  className="text-xs flex-1 min-w-0 border border-gray-300 dark:border-gray-600 rounded px-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                  value={childNameDraft}
                  onChange={(e) => setChildNameDraft(e.target.value)}
                  onBlur={() => commitChildRename(child.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") { e.preventDefault(); commitChildRename(child.id); }
                    if (e.key === "Escape") setEditingChildId(null);
                  }}
                />
              ) : (
                <span
                  className={`text-xs flex-1 min-w-0 ${child.done ? "line-through text-gray-400 dark:text-gray-600" : "text-gray-600 dark:text-gray-400"} ${editing ? "cursor-text" : ""}`}
                  onDoubleClick={editing ? () => { setChildNameDraft(child.text); setEditingChildId(child.id); } : undefined}
                >
                  {child.text}
                </span>
              )}
              {editing && editingChildId !== child.id && (
                <button type="button" onClick={() => onDeleteChild(subtask.id, child.id)} className={DEL_BTN}>×</button>
              )}
            </div>
          ))}
          {editing && (
            <div className="pt-0.5">
              <input
                className="w-full max-w-[10rem] text-xs border border-gray-200 dark:border-gray-700 rounded px-1.5 py-0.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                value={newChildText}
                onChange={(e) => setNewChildText(e.target.value)}
                onBlur={addChild}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addChild(); } }}
                placeholder="add sub-task..."
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CalendarTaskList({ subtasks, onUpdate, assignmentId, editing }) {
  const [newText, setNewText] = useState("");
  const displayed = subtasks || [];
  const updateSubtasks = (updated) => onUpdate(assignmentId, { subtasks: updated });

  const toggle = (id) => updateSubtasks((subtasks || []).map((s) => s.id === id ? { ...s, done: !s.done } : s));
  const remove = (id) => updateSubtasks((subtasks || []).filter((s) => s.id !== id));
  const add = () => {
    const text = newText.trim();
    if (!text) return;
    updateSubtasks([...(subtasks || []), { id: String(Date.now()), text, done: false, children: [] }]);
    setNewText("");
  };
  const toggleChild = (sid, cid) => updateSubtasks((subtasks || []).map((s) =>
    s.id === sid ? { ...s, children: (s.children || []).map((c) => c.id === cid ? { ...c, done: !c.done } : c) } : s));
  const deleteChild = (sid, cid) => updateSubtasks((subtasks || []).map((s) =>
    s.id === sid ? { ...s, children: (s.children || []).filter((c) => c.id !== cid) } : s));
  const addChild = (sid, text) => updateSubtasks((subtasks || []).map((s) =>
    s.id === sid ? { ...s, children: [...(s.children || []), { id: String(Date.now()), text, done: false }] } : s));
  const reorderChildren = (sid, children) => updateSubtasks((subtasks || []).map((s) =>
    s.id === sid ? { ...s, children } : s));
  const rename = (id, text) => updateSubtasks((subtasks || []).map((s) =>
    s.id === id ? { ...s, text } : s));
  const renameChild = (sid, cid, text) => updateSubtasks((subtasks || []).map((s) =>
    s.id === sid ? { ...s, children: (s.children || []).map((c) => c.id === cid ? { ...c, text } : c) } : s));

  const topDrag = useDrag(displayed, (reordered) => updateSubtasks(reordered));

  return (
    <div className="space-y-1 pt-1">
      {displayed.map((s, i) => (
        <CalendarTaskItem
          key={s.id}
          subtask={s}
          onToggle={() => toggle(s.id)}
          onDelete={() => remove(s.id)}
          onToggleChild={toggleChild}
          onDeleteChild={deleteChild}
          onAddChild={addChild}
          onReorderChildren={reorderChildren}
          onRename={rename}
          onRenameChild={renameChild}
          editing={editing}
          isDragging={topDrag.dragIdx === i}
          dragHandleProps={editing ? topDrag.getProps(i) : {}}
        />
      ))}
      {editing && (
        <div className="pt-0.5">
          <input
            className="w-full max-w-[10rem] text-xs border border-gray-200 dark:border-gray-700 rounded px-1.5 py-0.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            onBlur={add}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
            placeholder="add task..."
          />
        </div>
      )}
    </div>
  );
}

function createEmptyTask(text = "") {
  return {
    id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    text,
    done: false,
    children: [],
  };
}

function StarIcon({ className = "" }) {
  return <span className={`inline-flex items-center justify-center text-[10px] leading-none text-white flex-shrink-0 ${className}`}>★</span>;
}

function isEditableTarget(target) {
  if (!(target instanceof Element)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.closest("[contenteditable=\"true\"]");
}

function AddPanel({ onAdd, onClose, initialDueDate = "", onDraftChange }) {
  const [form, setForm] = useState({
    title: "", class: "AI/ML", status: "not started", length: "medium",
    due_date: initialDueDate, due_time: "", notes: "",
  });

  useEffect(() => {
    setForm({
      title: "", class: "AI/ML", status: "not started", length: "medium",
      due_date: initialDueDate, due_time: "", notes: "",
    });
  }, [initialDueDate]);

  useEffect(() => {
    onDraftChange?.(form);
  }, [form, onDraftChange]);

  useEffect(() => () => {
    onDraftChange?.(null);
  }, [onDraftChange]);

  const set = (key) => (e) => setForm((p) => ({ ...p, [key]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    onDraftChange?.(null);
    onAdd({ ...form, title: form.title.trim() });
    onClose();
  };

  return (
    <>
      <PanelHeader title="new assignment" onClose={onClose} />
      <form
        onSubmit={handleSubmit}
        onMouseDown={(e) => e.stopPropagation()}
        className="p-3 flex flex-col gap-2 flex-1 overflow-y-auto"
      >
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

function DetailPanel({ a, onUpdate, onDelete, onClose, onDraftChange }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ ...a, subtasks: Array.isArray(a.subtasks) ? a.subtasks : [] });
  const [addingTaskInline, setAddingTaskInline] = useState(false);
  const [newTaskText, setNewTaskText] = useState("");
  const [taskEditing, setTaskEditing] = useState(false);

  useEffect(() => {
    if (!editing) setDraft({ ...a, subtasks: Array.isArray(a.subtasks) ? a.subtasks : [] });
  }, [a, editing]);

  useEffect(() => {
    onDraftChange?.(editing ? draft : null);
  }, [draft, editing, onDraftChange]);

  useEffect(() => () => {
    onDraftChange?.(null);
  }, [onDraftChange]);

  useEffect(() => {
    setTaskEditing(false);
    setAddingTaskInline(false);
    setNewTaskText("");
  }, [a.id]);

  const colors = CLASS_COLORS[a.class] || { dot: "bg-gray-500", label: "text-gray-600 dark:text-gray-400" };
  const set = (key) => (e) => setDraft((p) => ({ ...p, [key]: e.target.value }));

  const handleSave = () => {
    onDraftChange?.(null);
    onUpdate(a.id, draft);
    setEditing(false);
  };
  const handleDelete = () => {
    onDraftChange?.(null);
    onDelete(a.id);
    onClose();
  };
  const handleStartAddTask = () => {
    setAddingTaskInline(true);
    setNewTaskText("");
  };
  const handleCommitAddTask = () => {
    const text = newTaskText.trim();
    setAddingTaskInline(false);
    setNewTaskText("");
    if (!text) return;
    onUpdate(a.id, {
      ...a,
      subtasks: [...(Array.isArray(a.subtasks) ? a.subtasks : []), createEmptyTask(text)],
    });
  };

  return (
    <>
      <PanelHeader title="details" />

      {editing ? (
        <form
          className="p-3 flex flex-col gap-2 flex-1 overflow-y-auto"
          onMouseDown={(e) => e.stopPropagation()}
          onSubmit={(e) => {
            e.preventDefault();
            handleSave();
          }}
        >
          <div className="flex items-center gap-1.5">
            <span className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${colors.dot}`} />
            <span className={`text-sm font-medium ${colors.label} flex-1 min-w-0`}>{draft.class}</span>
          </div>
          <div className="flex items-start justify-between gap-1.5 pt-2">
            <button type="button" onClick={handleDelete}
              className="text-xs px-1.5 py-0.5 rounded border border-red-200 dark:border-red-800 text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex-shrink-0">
              delete
            </button>
            <div className="flex items-start gap-1.5">
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, status: prev.status === "done" ? "not started" : "done" }))}
                className={`text-xs px-1.5 py-0.5 rounded border transition-colors flex-shrink-0 ${draft.status === "done" ? "border-gray-200 dark:border-gray-700 text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-gray-800/60" : "border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"}`}
              >
                done
              </button>
              <button type="submit"
                className="text-xs px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0">
                save
              </button>
            </div>
          </div>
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
        </form>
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
            <button type="button" onClick={a.status === "done" ? undefined : () => onUpdate(a.id, { ...a, status: "done" })} disabled={a.status === "done"}
              className={`text-xs px-1.5 py-0.5 rounded border transition-colors flex-shrink-0 ${a.status === "done" ? "border-gray-200 dark:border-gray-700 text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-gray-800/60 opacity-70 cursor-default" : "border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"}`}>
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
          {Array.isArray(a.subtasks) && a.subtasks.length > 0 ? (
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="text-sm text-gray-400 dark:text-gray-500">tasks</div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleStartAddTask}
                    className="h-5 w-5 flex items-center justify-center rounded border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                    title="add task"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => setTaskEditing((value) => !value)}
                    className="text-xs px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                  >
                    {taskEditing ? "save" : "edit"}
                  </button>
                </div>
              </div>
              {taskEditing ? (
                <CalendarTaskList subtasks={a.subtasks} onUpdate={onUpdate} assignmentId={a.id} editing />
              ) : (
                <EditableTaskTree subtasks={a.subtasks} assignmentId={a.id} onUpdate={onUpdate} />
              )}
              {addingTaskInline ? (
                <div className="mt-2">
                  <input
                    autoFocus
                    className={INPUT_CLS}
                    value={newTaskText}
                    onChange={(e) => setNewTaskText(e.target.value)}
                    onBlur={handleCommitAddTask}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleCommitAddTask();
                      }
                      if (e.key === "Escape") {
                        setAddingTaskInline(false);
                        setNewTaskText("");
                      }
                    }}
                    placeholder="task"
                  />
                </div>
              ) : null}
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="text-sm text-gray-400 dark:text-gray-500">tasks</div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleStartAddTask}
                    className="h-5 w-5 flex items-center justify-center rounded border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                    title="add task"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => setTaskEditing((value) => !value)}
                    className="text-xs px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                  >
                    {taskEditing ? "save" : "edit"}
                  </button>
                </div>
              </div>
              {taskEditing ? (
                <CalendarTaskList subtasks={a.subtasks || []} onUpdate={onUpdate} assignmentId={a.id} editing />
              ) : null}
              {addingTaskInline ? (
                <input
                  autoFocus
                  className={INPUT_CLS}
                  value={newTaskText}
                  onChange={(e) => setNewTaskText(e.target.value)}
                  onBlur={handleCommitAddTask}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleCommitAddTask();
                    }
                    if (e.key === "Escape") {
                      setAddingTaskInline(false);
                      setNewTaskText("");
                    }
                  }}
                  placeholder="task"
                />
              ) : null}
            </div>
          )}
        </div>
      )}
    </>
  );
}

export default function CalendarView({
  assignments,
  onAdd,
  onUpdate,
  onDelete,
  selectedId,
  onSelectIdChange,
}) {
  const today = new Date();
  const [adding, setAdding] = useState(false);
  const [addDate, setAddDate] = useState("");
  const [focusDate, setFocusDate] = useState(today);
  const [viewDate, setViewDate] = useState(() => getWeekStart(today));
  const [contextMenu, setContextMenu] = useState(null); // { x, y, date?, assignment? }
  const [draftAssignment, setDraftAssignment] = useState(null);
  const rootRef = useRef(null);
  const menuRef = useRef(null);
  const moveHistoryRef = useRef([]);

  // Drag state — only the selected assignment can be dragged
  const dragRef = useRef(null); // { assignment, startX, startY, started }
  const dropTargetRef = useRef(null);
  const justDraggedRef = useRef(false);
  const [dragAssignmentId, setDragAssignmentId] = useState(null);
  const [dropTarget, setDropTarget] = useState(null); // ISO date string of hovered cell

  const clearDragState = () => {
    dragRef.current = null;
    dropTargetRef.current = null;
    justDraggedRef.current = false;
    setDragAssignmentId(null);
    setDropTarget(null);
  };

  const clearDraftAssignment = () => setDraftAssignment(null);

  const setSelectedId = (value) => {
    if (typeof onSelectIdChange === "function") onSelectIdChange(value);
  };

  const moveAssignment = (assignment, dueDate, { recordHistory = true } = {}) => {
    if (!assignment || !dueDate) return;
    const from = (assignment.due_date || "").slice(0, 10);
    if (from === dueDate) return;
    if (recordHistory) {
      moveHistoryRef.current.push({ id: assignment.id, from, to: dueDate });
    }
    clearDraftAssignment();
    onUpdate?.(assignment.id, { due_date: dueDate });
  };

  const openContextMenu = (clientX, clientY, options = {}) => {
    const rect = rootRef.current?.getBoundingClientRect();
    setContextMenu({
      x: Math.max(8, rect ? clientX - rect.left : clientX),
      y: Math.max(8, rect ? clientY - rect.top : clientY),
      date: options.date || null,
      assignment: options.assignment || null,
    });
  };

  useLayoutEffect(() => {
    if (!contextMenu || !rootRef.current || !menuRef.current) return;

    const rootRect = rootRef.current.getBoundingClientRect();
    const menuRect = menuRef.current.getBoundingClientRect();
    const maxX = Math.max(8, rootRect.width - menuRect.width - 8);
    const maxY = Math.max(8, rootRect.height - menuRect.height - 8);
    const clampedX = Math.min(Math.max(8, contextMenu.x), maxX);
    const clampedY = Math.min(Math.max(8, contextMenu.y), maxY);

    if (clampedX !== contextMenu.x || clampedY !== contextMenu.y) {
      setContextMenu((prev) => (prev ? { ...prev, x: clampedX, y: clampedY } : prev));
    }
  }, [contextMenu]);

  useEffect(() => {
    if (!contextMenu) return undefined;

    const closeMenu = () => setContextMenu(null);
    document.addEventListener("click", closeMenu);
    document.addEventListener("contextmenu", closeMenu);
    window.addEventListener("blur", closeMenu);

    return () => {
      document.removeEventListener("click", closeMenu);
      document.removeEventListener("contextmenu", closeMenu);
      window.removeEventListener("blur", closeMenu);
    };
  }, [contextMenu]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
        if (isEditableTarget(e.target)) return;
        const lastMove = moveHistoryRef.current.pop();
        if (!lastMove) return;
        const assignment = (assignments || []).find((item) => item.id === lastMove.id);
        if (!assignment) return;
        e.preventDefault();
        moveAssignment(assignment, lastMove.from, { recordHistory: false });
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [assignments]);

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
          moveAssignment(d.assignment, target);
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
  }, [onUpdate, assignments]);

  const openAdd = () => {
    clearDragState();
    clearDraftAssignment();
    setContextMenu(null);
    setAdding(true);
    setAddDate("");
    setSelectedId(null);
  };
  const openAddForDate = (dueDate) => {
    clearDragState();
    clearDraftAssignment();
    setContextMenu(null);
    setAdding(true);
    setAddDate(dueDate || "");
    setSelectedId(null);
  };
  const closePanel = () => {
    clearDragState();
    clearDraftAssignment();
    setContextMenu(null);
    setAdding(false);
    setAddDate("");
    setSelectedId(null);
  };

  const selectEvent = (a) => {
    clearDragState();
    clearDraftAssignment();
    if (selectedId === a.id) { setSelectedId(null); return; }
    setSelectedId(a.id);
    setAdding(false);
  };

  const prevWeek = () => setViewDate((d) => {
    const n = new Date(d);
    n.setDate(n.getDate() - 7);
    setFocusDate((current) => {
      const next = new Date(current);
      next.setDate(next.getDate() - 7);
      return next;
    });
    return n;
  });

  const nextWeek = () => setViewDate((d) => {
    const n = new Date(d);
    n.setDate(n.getDate() + 7);
    setFocusDate((current) => {
      const next = new Date(current);
      next.setDate(next.getDate() + 7);
      return next;
    });
    return n;
  });

  const days = useMemo(() => getMonthGrid(viewDate), [viewDate]);

  const renderedAssignments = useMemo(() => {
    if (!draftAssignment) return assignments || [];
    const list = [...(assignments || [])];
    if (draftAssignment.id && list.some((a) => a.id === draftAssignment.id)) {
      return list.map((a) => (a.id === draftAssignment.id ? { ...a, ...draftAssignment } : a));
    }
    return [{ ...draftAssignment }, ...list];
  }, [assignments, draftAssignment]);

  const byDay = useMemo(() => {
    const map = new Map();
    for (const d of days) map.set(isoDate(d), []);
    for (const a of renderedAssignments) {
      if (!a) continue;
      const t = normalizeDue(a);
      if (t === null) continue;
      const key = isoDate(new Date(t));
      if (map.has(key)) map.get(key).push(a);
    }
    return map;
  }, [renderedAssignments, days]);

  const selectedAssignment = useMemo(
    () => (selectedId != null ? (assignments || []).find((a) => a.id === selectedId) ?? null : null),
    [selectedId, assignments]
  );

  // The assignment being dragged (for rendering the ghost preview in target cell)
  const draggedAssignment = useMemo(
    () => (dragAssignmentId != null ? renderedAssignments.find((a) => a.id === dragAssignmentId) ?? null : null),
    [dragAssignmentId, renderedAssignments]
  );

  const todayStr = isoDate(today);
  const viewMonth = focusDate.getMonth();
  const numRows = days.length / 7;

  const showMonthLabel = days.map((d, i) =>
    i === 0 || d.getMonth() !== days[i - 1].getMonth()
  );

  return (
    <div ref={rootRef} className="relative rounded-t-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 overflow-hidden flex h-full">

      {/* Calendar column */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">

        {/* Header with month nav */}
        <div className="flex items-center px-3 py-1.5 border-b border-gray-100 dark:border-gray-800">
          <span className="flex-1 text-sm font-medium text-gray-500 dark:text-gray-400 select-none">
            {MONTH_NAMES[focusDate.getMonth()]} {focusDate.getFullYear()}
          </span>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <button type="button" onClick={prevWeek} className={BTN_ICON} title="previous week"><span className="text-base leading-none inline-block">↑</span></button>
              <button type="button" onClick={nextWeek} className={BTN_ICON} title="next week"><span className="text-base leading-none inline-block">↓</span></button>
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
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  clearDragState();
                  openContextMenu(e.clientX, e.clientY, { date: key });
                }}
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
                          dragRef.current = { assignment: a, startX: e.clientX, startY: e.clientY, started: false };
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          clearDragState();
                          openContextMenu(e.clientX, e.clientY, { assignment: a, date: key });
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
                          {a.starred ? (
                            <StarIcon className="w-2 h-2" />
                          ) : (
                            <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${colors.dot}`} />
                          )}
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
                        {draggedAssignment.starred ? (
                          <StarIcon className="w-2 h-2" />
                        ) : (
                          <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${ghostColors.dot}`} />
                        )}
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
      <div
        className="w-52 flex-shrink-0 border-l border-gray-100 dark:border-gray-800 flex flex-col"
        onMouseDown={(e) => e.stopPropagation()}
      >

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
            <AddPanel
              onAdd={onAdd}
              onClose={closePanel}
              initialDueDate={addDate}
              onDraftChange={(draft) => {
                setDraftAssignment(draft ? { ...draft, id: "__draft_new_assignment__" } : null);
              }}
            />
          ) : selectedAssignment ? (
            <DetailPanel
              a={selectedAssignment}
              onUpdate={onUpdate}
              onDelete={onDelete}
              onClose={closePanel}
              onDraftChange={(draft) => {
                setDraftAssignment(draft ? { ...selectedAssignment, ...draft } : null);
              }}
            />
          ) : (
            <PlaceholderPanel />
          )}
        </div>
      </div>

      {contextMenu ? (
        <div
          ref={menuRef}
          className="absolute z-[100] w-40 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg py-1"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
        >
          {contextMenu.assignment ? (
            <>
              {(() => {
                const nextStatus = getNextStatus(contextMenu.assignment.status);
                if (!nextStatus || nextStatus === "done") return null;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdate?.(contextMenu.assignment.id, { status: nextStatus });
                      setContextMenu(null);
                    }}
                    className="w-full px-3 py-1.5 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
                  >
                    {`mark ${nextStatus}`}
                  </button>
                );
              })()}
              <button
                type="button"
                onClick={() => {
                  onUpdate?.(contextMenu.assignment.id, { status: "done" });
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                mark done
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdate?.(contextMenu.assignment.id, { starred: !contextMenu.assignment.starred });
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                {contextMenu.assignment.starred ? "remove star" : "add star"}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => openAddForDate(contextMenu.date)}
              className="w-full px-3 py-1.5 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              add assignment
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
