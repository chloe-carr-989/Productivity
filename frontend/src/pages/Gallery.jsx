import { useEffect, useState } from "react";

export default function Gallery() {
  const [snapshots, setSnapshots] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("http://localhost:5500/api/snapshots");
        if (res.ok) {
          const data = await res.json();
          setSnapshots(data);
        }
      } catch (err) {
        console.log("no snapshots yet");
      }
    };
    load();
  }, []);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  return (
    <div className="p-6 text-gray-100 relative">
      <h2 className="text-2xl font-semibold mb-4">Forest Gallery</h2>

      {snapshots.length === 0 ? (
        <div className="text-gray-400 italic">
          no snapshots yet — your future forests will appear here.
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {snapshots.map((s, i) => (
            <div
              key={i}
              className="bg-gray-800 rounded-lg shadow-md overflow-hidden cursor-pointer hover:opacity-90 transition"
              onClick={() =>
                setSelected(`http://localhost:5500/api/snapshots/${s.filename}`)
              }
            >
              <img
                src={`http://localhost:5500/api/snapshots/${s.filename}`}
                alt="forest snapshot"
                className="object-cover h-48 w-full"
              />
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50"
          onClick={() => setSelected(null)}
        >
          <img
            src={selected}
            alt="expanded forest"
            className="max-h-[90%] max-w-[90%] rounded-lg shadow-lg border border-gray-600"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            onClick={() => setSelected(null)}
            className="absolute top-6 right-6 text-white text-3xl hover:text-gray-300"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
