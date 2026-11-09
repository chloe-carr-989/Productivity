export function createTaskId(prefix = "task") {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// Subtask states cycle unchecked -> partial -> done. `done` stays the source of truth for finished.
const NEXT_TASK_STATE = { unchecked: "partial", partial: "done", done: "unchecked" };

export function taskState(task) {
  if (task?.done) return "done";
  return task?.partial ? "partial" : "unchecked";
}

export function withTaskState(task, state) {
  return { ...task, done: state === "done", partial: state === "partial" };
}

export function cycleTaskState(task) {
  return withTaskState(task, NEXT_TASK_STATE[taskState(task)]);
}

// Daily list bullets use "in progress" for the partial state.
export function stateFromBulletStatus(status) {
  if (status === "done") return "done";
  return status === "in progress" ? "partial" : "unchecked";
}

export function bulletStatusFromState(state) {
  if (state === "done") return "done";
  return state === "partial" ? "in progress" : undefined;
}

export function normalizeSubtasks(subtasks, prefix = "task", seen = new Set()) {
  if (!Array.isArray(subtasks)) return [];

  return subtasks.map((task) => {
    const rawId = typeof task?.id === "string" && task.id.trim() ? task.id.trim() : null;
    const nextId = rawId && !seen.has(rawId) ? rawId : createTaskId(prefix);
    seen.add(nextId);

    return {
      ...task,
      id: nextId,
      children: normalizeSubtasks(task?.children || [], "child", seen),
    };
  });
}

// This mirrors the editor's ID-based move behavior. Duplicate IDs make the move ambiguous.
export function moveTopLevelTaskById(list, movedId, targetId, mode) {
  if (!Array.isArray(list) || !movedId || !targetId || movedId === targetId) return list;

  const sourceIndex = list.findIndex((item) => item.id === movedId);
  const targetIndex = list.findIndex((item) => item.id === targetId);
  if (sourceIndex === -1 || targetIndex === -1) return list;

  const next = [...list];
  const [moved] = next.splice(sourceIndex, 1);
  if (!moved) return list;

  const adjustedTargetIndex = next.findIndex((item) => item.id === targetId);
  if (adjustedTargetIndex === -1) return list;

  if (mode === "into") {
    const target = next[adjustedTargetIndex];
    next[adjustedTargetIndex] = {
      ...target,
      children: [...(target.children || []), moved],
    };
    return next;
  }

  const insertIndex = mode === "after" ? adjustedTargetIndex + 1 : adjustedTargetIndex;
  next.splice(insertIndex, 0, moved);
  return next;
}
