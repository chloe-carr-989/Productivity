import { useEffect, useState, useRef } from "react";

export default function Grades() {
  const [classes, setClasses] = useState([]);
  const [activeClass, setActiveClass] = useState(
    parseInt(localStorage.getItem("activeClass")) || null
  );
  const [assignments, setAssignments] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [newClassName, setNewClassName] = useState("");
  const [newAssignment, setNewAssignment] = useState({
    name: "",
    type: "",
    time: "",
    score: "",
    time_spent: "",
  });

  const inputRefs = useRef({});

  useEffect(() => {
    const load = async () => {
      const res = await fetch("http://localhost:5500/api/classes");
      const data = await res.json();
      setClasses(data);
      if (data.length && !activeClass) setActiveClass(data[0].id);
    };
    load();
  }, []);

  useEffect(() => {
    const loadAssignments = async () => {
      if (activeClass) {
        const res = await fetch(
          `http://localhost:5500/api/grades/assignments/${activeClass}`
        );
        const data = await res.json();
        setAssignments(data);
      }
    };
    loadAssignments();
  }, [activeClass]);

  useEffect(() => {
    if (activeClass) {
      localStorage.setItem("activeClass", activeClass);
    }
  }, [activeClass]);

  const handleAddClass = async () => {
    if (!newClassName.trim()) return;
    const res = await fetch("http://localhost:5500/api/classes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newClassName.trim() }),
    });
    const newClass = await res.json();
    setClasses([...classes, newClass]);
    setActiveClass(newClass.id);
    setNewClassName("");
  };

  const handleAddAssignment = async () => {
    if (!activeClass) return;
    const payload = {
      ...newAssignment,
      time: newAssignment.time ? newAssignment.time.slice(0, 10) : null,
    };
    const res = await fetch(
      `http://localhost:5500/api/grades/assignments/${activeClass}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    if (res.ok) {
      const refreshed = await fetch(
        `http://localhost:5500/api/grades/assignments/${activeClass}`
      );
      const data = await refreshed.json();
      setAssignments(data);
      setNewAssignment({ ...newAssignment, name: "", type: "", score: "", time_spent: "" });
    }
  };

  const handleDoubleClick = (id, field) => {
    setEditingId(id);
    setTimeout(() => {
      const input = inputRefs.current[id]?.[field];
      if (input) {
        input.focus();
        if (field === "score" && input.value.includes("/")) {
          const slashIndex = input.value.indexOf("/");
          input.setSelectionRange(0, slashIndex);
        } else {
          input.select();
        }
      }
    }, 0);
  };

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm("Are you sure you want to delete this assignment?");
    if (!confirmDelete) return;
    await fetch(`http://localhost:5500/api/grades/assignments/${id}`, {
      method: "DELETE",
    });
    setAssignments(assignments.filter((a) => a.id !== id));
  };

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
        Grades
      </h2>

      <div className="flex items-center gap-2 mb-4">
        <input
          type="text"
          placeholder="New class name"
          value={newClassName}
          onChange={(e) => setNewClassName(e.target.value)}
          className="border border-gray-300 dark:border-gray-600 rounded p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
        />
        <button
          onClick={handleAddClass}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 dark:hover:bg-blue-700"
        >
          Add Class
        </button>
      </div>

      <div className="flex border-b border-gray-300 dark:border-gray-600 mb-4">
        {classes.map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveClass(c.id)}
            className={`px-4 py-2 border-b-2 transition ${
              activeClass === c.id
                ? "border-blue-500 text-blue-600 dark:text-blue-400 font-semibold"
                : "border-transparent hover:border-gray-300 dark:hover:border-gray-600 text-gray-600 dark:text-gray-300"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {activeClass && (
        <div className="bg-white dark:bg-gray-800 shadow rounded p-4">
          <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-gray-100">
            Assignments
          </h3>

          <table className="w-full border-collapse">
            <thead>
              <tr className="text-left bg-gray-100 dark:bg-gray-700">
                {['Name', 'Type', 'Time', 'Score', 'Percent', 'Time Spent (mins)'].map(h => (
                  <th key={h} className="p-2 border border-gray-300 dark:border-gray-600">{h}</th>
                ))}
                <th className="p-2 border border-gray-300 dark:border-gray-600"></th>

              </tr>
            </thead>
            <tbody>
              {assignments.map((a) => (
                <tr
                  key={a.id}
                  className="hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  {editingId === a.id ? (
                    <>
                      {['name', 'type', 'time', 'score', 'time_spent'].map((f) => (
                        <td key={f} className="p-2 border border-gray-300 dark:border-gray-600">
                          <input
                            ref={(el) => {
                              if (!inputRefs.current[a.id]) inputRefs.current[a.id] = {};
                              inputRefs.current[a.id][f] = el;
                            }}
                            type={f === 'time' ? 'date' : 'text'}
                            value={f === 'time' ? (a.time ? a.time.slice(0, 10) : '') : a[f] ?? ''}
                            onChange={(e) =>
                              setAssignments((prev) =>
                                prev.map((x) => (x.id === a.id ? { ...x, [f]: e.target.value } : x))
                              )
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                document.getElementById(`save-${a.id}`)?.click();
                              }
                            }}
                            className="bg-gray-800 border border-gray-700 rounded p-1 text-white w-full"
                          />
                        </td>
                      ))}

                      <td className="p-2 border border-gray-300 dark:border-gray-600 text-center">
                        <button
                          id={`save-${a.id}`}
                          onClick={async () => {
                            await fetch(`http://localhost:5500/api/grades/assignments/${a.id}`, {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                name: a.name,
                                type: a.type,
                                time: a.time?.slice(0, 10) || null,
                                score: a.score,
                                percent: parseFloat(a.percent) || 0,
                                time_spent: parseFloat(a.time_spent) || 0,
                              }),
                            });
                            const refreshed = await fetch(
                              `http://localhost:5500/api/grades/assignments/${activeClass}`
                            );
                            const updated = await refreshed.json();
                            setAssignments(updated);
                            setEditingId(null);
                          }}
                          className="bg-green-600 text-white px-3 py-1 rounded mr-2 hover:bg-green-700"
                        >
                          Save
                        </button>
                      </td>
                    </>
                  ) : (
                    <>
                      {['name', 'type', 'time', 'score', 'percent', 'time_spent'].map((f) => (
                        <td
                          key={f}
                          className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-200"
                          onDoubleClick={() => handleDoubleClick(a.id, f)}
                        >
                          {f === 'time'
                            ? a.time?.slice(0, 10) || ''
                            : a[f] ?? ''}
                        </td>
                      ))}
                      <td className="p-2 border border-gray-300 dark:border-gray-600 text-center">
                        <button
                          onClick={() => handleDelete(a.id)}
                          className="text-red-500 hover:text-red-700 text-lg font-bold"
                          title="Delete"
                        >
                          ×
                        </button>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 flex gap-2">
            {['name', 'type', 'time', 'score', 'time_spent'].map((field) => (
              <input
                key={field}
                type={field === 'time' ? 'date' : 'text'}
                placeholder={field === 'time_spent' ? 'Minutes' : field[0].toUpperCase() + field.slice(1)}
                value={newAssignment[field]}
                onChange={(e) => setNewAssignment({ ...newAssignment, [field]: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddAssignment();
                  }
                }}
                className="border rounded p-2 bg-white dark:bg-gray-800 text-gray-100"
              />
            ))}

            <button
              onClick={handleAddAssignment}
              className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 dark:hover:bg-green-700"
            >
              Add
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
