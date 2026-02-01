import { useState, useEffect } from "react";

export default function StartSession() {
  const [suggestions, setSuggestions] = useState([]);
  const [logs, setLogs] = useState([]);
  const [showPopup, setShowPopup] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [highlightedRow, setHighlightedRow] = useState(null);
  const [form, setForm] = useState({
    assignment_name: "",
    class_name: "",
    minutes_spent: "",
    productive_rating: "",
    date: "",
  });

  const fetchSuggestions = async () => {
    const res = await fetch("http://localhost:5500/api/breaks/suggest");
    const data = await res.json();
    setSuggestions(data);
  };

  const fetchLogs = async () => {
    const res = await fetch("http://localhost:5500/api/sessions/log");
    const data = await res.json();
    setLogs(data);
  };

  const addLog = async () => {
    if (!form.assignment_name || !form.class_name) return;
    await fetch("http://localhost:5500/api/sessions/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setForm({
      assignment_name: "",
      class_name: "",
      minutes_spent: "",
      productive_rating: "",
      date: "",
    });
    setShowPopup(false);
    fetchLogs();
  };

  const saveEdit = async (id, updated) => {
    await fetch(`http://localhost:5500/api/sessions/log/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
    });

    setEditingId(null);
    await fetchLogs();
    setHighlightedRow(id);
    setTimeout(() => setHighlightedRow(null), 1500);
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  // just start the rainforest, no full-screen overlay
  const handleStartStudy = async () => {
    try {
      await fetch("http://localhost:5500/api/start_rainforest", { method: "POST" });
      alert("Rainforest session started!");
    } catch (err) {
      console.error("failed to start rainforest:", err);
    }
  };

  return (
    <div className="text-gray-100 relative">
      <h2 className="text-2xl font-semibold mb-4">Start Session</h2>

      <div className="bg-gray-800 rounded shadow p-6 space-y-6">
        {/* main buttons */}
        <div className="flex gap-4">
          <button
            onClick={handleStartStudy}
            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition"
          >
            Start Studying
          </button>
          <button
            onClick={fetchSuggestions}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
          >
            Take a Break
          </button>
          <button
            onClick={() => setShowPopup(true)}
            className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700 transition"
          >
            Log Time
          </button>
        </div>

        {/* break suggestions */}
        {suggestions.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold mb-2">Suggested Break Ideas</h3>
            <ul className="list-disc pl-5 space-y-1 text-gray-300">
              {suggestions.map((idea, idx) => (
                <li key={idx}>{idea}</li>
              ))}
            </ul>
          </div>
        )}

        {/* logged sessions */}
        <div>
          <h3 className="text-lg font-semibold mb-2">Logged Sessions</h3>
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-700 text-left">
                <th className="p-2 border border-gray-600">Class</th>
                <th className="p-2 border border-gray-600">Assignment</th>
                <th className="p-2 border border-gray-600">Minutes</th>
                <th className="p-2 border border-gray-600">Rating</th>
                <th className="p-2 border border-gray-600">Date</th>
                <th className="p-2 border border-gray-600"></th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr
                  key={l.id}
                  className={`transition-colors duration-700 ${
                    highlightedRow === l.id ? "bg-green-700" : "hover:bg-gray-700"
                  }`}
                >
                  {editingId === l.id ? (
                    <>
                      {["class_name", "assignment_name", "minutes_spent", "productive_rating"].map((field) => (
                        <td key={field} className="p-2 border border-gray-600">
                          <input
                            type={
                              field.includes("minutes") || field.includes("rating")
                                ? "number"
                                : "text"
                            }
                            value={l[field]}
                            onChange={(e) =>
                              setLogs((prev) =>
                                prev.map((x) =>
                                  x.id === l.id
                                    ? { ...x, [field]: e.target.value }
                                    : x
                                )
                              )
                            }
                            className="bg-gray-800 border border-gray-700 rounded p-1 text-white w-full"
                          />
                        </td>
                      ))}
                      <td className="p-2 border border-gray-600">
                        <input
                          type="date"
                          value={l.created_at.split("T")[0]}
                          onChange={(e) =>
                            setLogs((prev) =>
                              prev.map((x) =>
                                x.id === l.id
                                  ? { ...x, created_at: e.target.value }
                                  : x
                              )
                            )
                          }
                          className="bg-gray-800 border border-gray-700 rounded p-1 text-white w-full"
                        />
                      </td>
                      <td className="p-2 border border-gray-600 text-center">
                        <button
                          onClick={() => {
                            saveEdit(l.id, {
                              class_name: l.class_name,
                              assignment_name: l.assignment_name,
                              minutes_spent: l.minutes_spent,
                              productive_rating: l.productive_rating,
                              date: l.created_at.split("T")[0],
                            });
                            setEditingId(null);
                          }}
                          className="bg-green-600 text-white px-3 py-1 rounded mr-2 hover:bg-green-700"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="bg-gray-600 text-white px-3 py-1 rounded hover:bg-gray-700"
                        >
                          Cancel
                        </button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="p-2 border border-gray-600">{l.class_name}</td>
                      <td className="p-2 border border-gray-600">{l.assignment_name}</td>
                      <td className="p-2 border border-gray-600">{l.minutes_spent}</td>
                      <td className="p-2 border border-gray-600">{l.productive_rating}</td>
                      <td className="p-2 border border-gray-600">
                        {new Date(l.created_at).toLocaleDateString()}
                      </td>
                      <td className="p-2 border border-gray-600 text-center">
                        <button
                          onClick={() => setEditingId(l.id)}
                          className="bg-yellow-600 text-white px-3 py-1 rounded hover:bg-yellow-700"
                        >
                          Edit
                        </button>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* popup modal */}
      {showPopup && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50">
          <div className="bg-gray-900 p-6 rounded-lg shadow-lg w-96 relative">
            <h3 className="text-xl font-semibold mb-4 text-white">Log Study Time</h3>
            <button
              onClick={() => setShowPopup(false)}
              className="absolute top-2 right-3 text-gray-400 hover:text-gray-200 text-xl"
            >
              ×
            </button>

            <div className="space-y-3">
              {["assignment_name", "class_name", "minutes_spent", "productive_rating"].map((f) => (
                <input
                  key={f}
                  type={f.includes("minutes") || f.includes("rating") ? "number" : "text"}
                  placeholder={
                    f === "assignment_name"
                      ? "Assignment"
                      : f === "class_name"
                      ? "Class"
                      : f === "minutes_spent"
                      ? "Minutes"
                      : "Rating (1-5)"
                  }
                  value={form[f]}
                  onChange={(e) => setForm({ ...form, [f]: e.target.value })}
                  className="border border-gray-700 bg-gray-800 text-white rounded p-2 w-full focus:ring-2 focus:ring-purple-500"
                />
              ))}

              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="border border-gray-700 bg-gray-800 text-white rounded p-2 w-full focus:ring-2 focus:ring-purple-500"
              />

              <button
                onClick={addLog}
                className="w-full bg-purple-600 text-white py-2 rounded hover:bg-purple-700 transition"
              >
                Save Log
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
