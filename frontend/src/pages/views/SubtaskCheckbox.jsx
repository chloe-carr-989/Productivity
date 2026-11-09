import { useEffect, useRef } from "react";
import { taskState } from "./taskTreeUtils";

// Native checkbox with the indeterminate dash standing in for "partial".
export default function SubtaskCheckbox({ task, onCycle, className = "" }) {
  const ref = useRef(null);
  const state = taskState(task);

  // Runs every render: the browser clears `indeterminate` on click regardless of React state
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = state === "partial";
  });

  return (
    <input
      ref={ref}
      type="checkbox"
      checked={state === "done"}
      onChange={onCycle}
      title={state}
      className={`w-3 h-3 flex-shrink-0 accent-gray-600 dark:accent-gray-400 cursor-pointer ${className}`}
    />
  );
}
