import { useEffect, useState } from "react";


export default function Sudoku() {
  const [difficulty, setDifficulty] = useState("easy");
  const [board, setBoard] = useState(Array.from({ length: 9 }, () => Array(9).fill(0)));
  const [locked, setLocked] = useState(Array.from({ length: 9 }, () => Array(9).fill(false)));
  const [loading, setLoading] = useState(false);
  const [activeNum, setActiveNum] = useState(null);
  const [incorrect, setIncorrect] = useState([]);
  const [message, setMessage] = useState("");


  useEffect(() => {
    // try to restore last used difficulty
    const savedState = localStorage.getItem("sudokuState");
    const lastDiff = savedState ? JSON.parse(savedState).difficulty : "easy";
    setDifficulty(lastDiff);

    // load the board + locked for that difficulty if present
    const diffSave = localStorage.getItem(`sudoku-${lastDiff}`);
    if (diffSave) {
      const { board: savedBoard, locked: savedLocked } = JSON.parse(diffSave);
      setBoard(savedBoard);
      setLocked(savedLocked || savedBoard.map(r => r.map(n => n !== 0)));
    } else {
      // if no saved puzzle at all, generate one
      changeDifficulty(lastDiff);
    }
  }, []);


  useEffect(() => {
    localStorage.setItem("sudokuState", JSON.stringify({ board, difficulty }));
  }, [board, difficulty]);

  useEffect(() => {
    if (!localStorage.getItem("sudokuState")) {
      changeDifficulty("easy");
    }
  }, []);



  const changeDifficulty = async (diff) => {
    setDifficulty(diff);
    setLoading(true);

    try {
      // check if a saved board already exists for this difficulty
      const saved = localStorage.getItem(`sudoku-${diff}`);
      if (saved) {
        const { board: savedBoard, locked: savedLocked } = JSON.parse(saved);
        setBoard(savedBoard);
        setLocked(savedLocked || savedBoard.map(r => r.map(n => n !== 0)));

        setIncorrect([]);
        setLoading(false);
        return;
      }

      // otherwise, fetch a new one
      const res = await fetch(`http://localhost:5500/api/sudoku/generate?difficulty=${diff}`);
      const data = await res.json();
      const lockedInit = data.board.map(r => r.map(n => n !== 0));
      setBoard(data.board);
      setLocked(lockedInit);
      setIncorrect([]);

      localStorage.setItem(`sudoku-${diff}`, JSON.stringify({ board: data.board, locked: lockedInit }));
      localStorage.setItem(`sudoku-${diff}-start`, JSON.stringify({ board: data.board, locked: lockedInit }));


    } catch (err) {
      console.error(err);
      alert("Could not load Sudoku.");
    } finally {
      setLoading(false);
    }
  };


  const handleChange = (r, c, value) => {
    if (locked[r][c]) return;
    if (!/^[1-9]?$/.test(value)) return;
    const copy = board.map((row) => [...row]);
    copy[r][c] = value ? parseInt(value) : 0;
    setActiveNum(value ? parseInt(value) : null);
    setBoard(copy);
    localStorage.setItem(`sudoku-${difficulty}`, JSON.stringify({ board: copy, locked }));

    setIncorrect([]); // clear highlights after typing
  };

  const handleKeyNav = (e, r, c) => {
    const dirs = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (!dirs[e.key]) return;
    e.preventDefault();
    const [dr, dc] = dirs[e.key];
    const nr = Math.max(0, Math.min(8, r + dr));
    const nc = Math.max(0, Math.min(8, c + dc));
    const next = document.querySelector(`[data-cell='${nr}-${nc}']`);
    if (next) next.focus();
  };


  const checkSolution = () => {
    const errors = [];
    let filledCount = 0;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const val = board[r][c];
        if (val === 0) continue;
        filledCount++;

        const rowConflict = board[r].some((v, ci) => ci !== c && v === val);
        const colConflict = board.some((rowi, ri) => ri !== r && rowi[c] === val);

        const br = Math.floor(r / 3) * 3;
        const bc = Math.floor(c / 3) * 3;
        let blockConflict = false;
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 3; j++) {
            const rr = br + i, cc = bc + j;
            if ((rr !== r || cc !== c) && board[rr][cc] === val)
              blockConflict = true;
          }

        if (rowConflict || colConflict || blockConflict)
          errors.push(`${r}-${c}`);
      }
    }

    setIncorrect(errors);

    if (errors.length > 0) {
      setMessage("Something’s not quite right yet.");
    } else if (filledCount === 81) {
      setMessage("Perfect! 🎉 You solved it!");
    } else {
      setMessage("Looks good so far — keep going!");
    }
  };


  const regenerate = async () => {
    if (!window.confirm(`Generate a new ${difficulty} Sudoku? This will erase your current progress.`))
      return;

    setLoading(true);
    try {
      const res = await fetch(`http://localhost:5500/api/sudoku/generate?difficulty=${difficulty}`);
      const data = await res.json();

      // update current board
      setBoard(data.board);
      setLocked(data.board.map(r => r.map(n => n !== 0)));
      setIncorrect([]);

      // overwrite only the current difficulty’s stored board
      localStorage.setItem(`sudoku-${difficulty}`, JSON.stringify({ board: data.board }));
      localStorage.setItem(`sudoku-${difficulty}-start`, JSON.stringify({ board: data.board }));

    } catch (err) {
      console.error(err);
      alert("Could not regenerate Sudoku.");
    } finally {
      setLoading(false);
    }
  };


  const reset = () => {
    if (!window.confirm("Reset this Sudoku to its starting state?")) return;
    const saved = localStorage.getItem(`sudoku-${difficulty}-start`);
    if (saved) {
      const parsed = JSON.parse(saved);
      const start = parsed.board;
      const startLocked = parsed.locked || start.map(r => r.map(n => n !== 0));

      setBoard(start);
      setLocked(startLocked);
      setIncorrect([]);

      // update the current difficulty’s stored state too
      localStorage.setItem(
        `sudoku-${difficulty}`,
        JSON.stringify({ board: start, locked: startLocked })
      );
    }
  };




  return (
    <div className="flex flex-col items-center relative">

      {/* difficulty selector */}
      <div className="mb-3 flex gap-2">
        {["easy", "medium", "hard"].map((diff) => (
          <button
            key={diff}
            onClick={() => changeDifficulty(diff)}
            className={`px-3 py-1 rounded capitalize ${
              difficulty === diff
                ? "bg-blue-600 text-white"
                : "bg-gray-300 dark:bg-gray-700 text-gray-900 dark:text-gray-200"
            }`}
          >
            {diff}
          </button>
        ))}
      </div>

      <div
        className="relative grid grid-cols-9 gap-[1px] bg-gray-600 dark:bg-gray-700 rounded overflow-hidden shadow-lg"
        style={{ width: "fit-content" }}
      >
        {board.map((row, r) =>
          row.map((num, c) => {
            const key = `${r}-${c}`;
            const isLocked = locked[r][c];
            const isWrong = incorrect.includes(key);
            return (
              <input
                key={key}
                value={num === 0 ? "" : num}
                onChange={(e) => handleChange(r, c, e.target.value)}
                onKeyDown={(e) => handleKeyNav(e, r, c)}
                onFocus={() => setActiveNum(num || null)}
                onBlur={() => setActiveNum(null)}
                data-cell={`${r}-${c}`}
                readOnly={isLocked}
                className={`w-10 h-10 text-center text-lg border border-gray-600 dark:border-gray-700
                  bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100
                  ${
                    isLocked
                      ? "opacity-70 font-semibold cursor-default"
                      : "hover:bg-gray-100 dark:hover:bg-gray-700"
                  }
                  ${!isLocked && isWrong ? "bg-red-400 dark:bg-red-600 text-white" : ""}
                  ${activeNum && num === activeNum ? "bg-blue-200 dark:bg-blue-800" : ""}

                `}
              />
            );
          })
        )}
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white text-xl font-semibold z-10">
            Loading...
          </div>
        )}


        {/* bold 3x3 outlines */}
        <div className="absolute inset-0 pointer-events-none">
          {[1, 2].map((i) => (
            <div
              key={`h-${i}`}
              className="absolute left-0 right-0 border-t-2 border-gray-500 dark:border-gray-400"
              style={{ top: `${(i * 100) / 3}%` }}
            />
          ))}
          {[1, 2].map((i) => (
            <div
              key={`v-${i}`}
              className="absolute top-0 bottom-0 border-l-2 border-gray-500 dark:border-gray-400"
              style={{ left: `${(i * 100) / 3}%` }}
            />
          ))}
        </div>
      </div>

      <div className="flex gap-3 mt-4">
        <button
          onClick={reset}
          className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded"
        >
          Reset
        </button>
        <button
          onClick={checkSolution}
            className={`px-4 py-2 rounded text-white ${
              incorrect.length === 0
                  ? "bg-green-600 hover:bg-green-700"
                  : "bg-yellow-500 hover:bg-yellow-600"
            }`}
        >
          Check Solution
        </button>

        <button
          onClick={regenerate}
          className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
        >
          Regenerate
        </button>
        {message && (
          <div className="mt-3 text-lg font-semibold text-gray-900 dark:text-gray-100">
            {message}
          </div>
        )}


      </div>
    </div>
  );
}
