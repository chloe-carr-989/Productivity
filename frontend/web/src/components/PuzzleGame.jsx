import { useEffect, useMemo, useState } from "react";

export default function PuzzleGame() {
  // grid (will switch to 5x4 for portrait)
  const [rows, setRows] = useState(4);
  const [cols, setCols] = useState(5);

  // gallery / selection
  const [images, setImages] = useState([]);
  const [selected, setSelected] = useState(null);

  // board sizing
  const [displayW, setDisplayW] = useState(500);
  const [displayH, setDisplayH] = useState(400);

  // scrambled mapping: at tile position i, show source cell order[i]
  const [order, setOrder] = useState([]);
  const [selectedTile, setSelectedTile] = useState(null);
  const [isSolved, setIsSolved] = useState(false);
  const [showFlash, setShowFlash] = useState(false);

  // load list from backend
  useEffect(() => {
    fetch("http://localhost:5500/api/puzzle_images")
      .then((r) => r.json())
      .then((files) =>
        setImages(files.map((f) => `http://localhost:5500/api/puzzle_images/${f}`))
      )
      .catch(console.error);
  }, []);

  // when an image is chosen: detect orientation, size board, build scrambled order
  useEffect(() => {
    if (!selected) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = selected;

    img.onload = () => {
      // pick grid based on orientation
      const landscape = img.width >= img.height;
      const nextRows = landscape ? 4 : 5;
      const nextCols = landscape ? 5 : 4;
      setRows(nextRows);
      setCols(nextCols);

      // fit image inside 500x400 preserving aspect
      const maxW = 500;
      const maxH = 400;
      let w = maxW;
      let h = (img.height / img.width) * w;
      if (h > maxH) {
        h = maxH;
        w = (img.width / img.height) * h;
      }
      setDisplayW(w);
      setDisplayH(h);

      // build scrambled mapping 0..n-1 (Fisher-Yates)
      const n = nextRows * nextCols;
      const arr = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      setOrder(arr);
      setSelectedTile(null);
      setIsSolved(false);
    };
  }, [selected]);

  // derived tile size
  const pieceW = useMemo(() => displayW / cols, [displayW, cols]);
  const pieceH = useMemo(() => displayH / rows, [displayH, rows]);

  // helpers to convert cell index <-> (x,y)
  const idxToXY = (idx) => [idx % cols, Math.floor(idx / cols)];

  const handleTileClick = (i) => {
    if (isSolved) return;

    if (selectedTile === null) {
      setSelectedTile(i);
      return;
    }
    if (selectedTile === i) {
      setSelectedTile(null);
      return;
    }

    // swap the mapping at positions i and selectedTile
    const next = [...order];
    [next[i], next[selectedTile]] = [next[selectedTile], next[i]];
    setOrder(next);
    setSelectedTile(null);

    // solved when mapping is identity (order[i] === i)
    const done = next.every((v, k) => v === k);
    if (done) {
      setIsSolved(true);       // keep borders hidden for this puzzle
      setShowFlash(true);      // show overlay once
      setTimeout(() => setShowFlash(false), 1000); // fade after 1s
    }

  };

  // --- Gallery view ---
  if (!selected) {
    return (
      <div>
        <h3 className="text-lg font-semibold mb-4">Choose a puzzle image</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {images.map((src, i) => (
            <img
              key={i}
              src={src}
              alt={`puzzle ${i}`}
              className="w-full h-70 object-cover rounded-lg cursor-pointer hover:opacity-80 transition"
              onClick={() => setSelected(src)}
            />
          ))}
        </div>
      </div>
    );
  }

  // --- Puzzle view ---
  return (
    <div className="flex flex-col items-center">
      <div
        className="relative bg-gray-900 border border-gray-700 rounded-lg overflow-hidden"
        style={{ width: displayW, height: displayH }}
      >
        {order.map((srcIdx, posIdx) => {
          // where the tile is drawn (grid position)
          const [tx, ty] = idxToXY(posIdx);
          // which slice of the image to show (source cell)
          const [sx, sy] = idxToXY(srcIdx);

          return (
            <div
              key={posIdx}
              onClick={() => handleTileClick(posIdx)}
                className={`absolute cursor-pointer rounded-sm overflow-hidden border transition-colors duration-300 ${
                  isSolved
                    ? "border-transparent"
                    : selectedTile === posIdx
                      ? "border-yellow-400 shadow-yellow-400 shadow-lg z-10"
                      : "border-gray-800"
                }`}

              style={{
                width: `${pieceW}px`,
                height: `${pieceH}px`,
                left: `${tx * pieceW}px`,
                top: `${ty * pieceH}px`,
                // draw the selected image scaled to board size;
                // shift background so this cell shows the correct slice
                backgroundImage: `url(${selected})`,
                backgroundRepeat: "no-repeat",
                backgroundSize: `${displayW}px ${displayH}px`,
                backgroundPosition: `-${sx * pieceW}px -${sy * pieceH}px`,
              }}
            />
          );
        })}

        {showFlash && (
          <div className="absolute inset-0 flex items-center justify-center bg-green-500/40 backdrop-blur-sm z-20 rounded-lg transition-opacity duration-700">
            <h2 className="text-3xl font-bold text-white drop-shadow-lg">
              Puzzle solved!
            </h2>
          </div>
        )}


      </div>

      <div className="mt-4 flex gap-3">
        <button
          onClick={() => setSelected(null)}
          className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded"
        >
          ← Back to Gallery
        </button>
        <button
          onClick={() => {
            // reshuffle without leaving puzzle
            const n = rows * cols;
            const arr = Array.from({ length: n }, (_, i) => i);
            for (let i = n - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [arr[i], arr[j]] = [arr[j], arr[i]];
            }
            setOrder(arr);
            setIsSolved(false);
          }}
          className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded"
        >
          Shuffle
        </button>
      </div>
    </div>
  );
}
