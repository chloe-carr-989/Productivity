import { useState } from "react";
import Sudoku from "../components/Sudoku";
import PuzzleGame from "../components/PuzzleGame";
import GameBanner from "../components/GameBanner";


export default function Breaks() {
  const [activeGame, setActiveGame] = useState(null);

  // game gallery
  if (!activeGame) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
        <div
          onClick={() => setActiveGame("sudoku")}
          className="relative bg-gray-800 rounded-lg shadow-md hover:shadow-xl hover:scale-[1.03] transition cursor-pointer overflow-hidden"
        >
          <img
            src="/game_covers/sudoku_cover.png"
            alt="Sudoku cover"
            className="w-full h-100 object-cover opacity-90 hover:opacity-100 transition"


          />
          <div className="absolute inset-0 bg-black/40 flex items-end justify-center pb-3">
            <h3 className="text-lg font-semibold text-white drop-shadow-md">Sudoku</h3>
          </div>
        </div>

        <div
          onClick={() => setActiveGame("puzzle")}
          className="relative bg-gray-800 rounded-lg shadow-md hover:shadow-xl hover:scale-[1.03] transition cursor-pointer overflow-hidden"
        >
          <img
            src="/game_covers/puzzle_cover.png"
            alt="Puzzle Game cover"
            className="w-full h-100 object-cover opacity-90 hover:opacity-100 transition"
          />
          <div className="absolute inset-0 bg-black/40 flex items-end justify-center pb-3">
            <h3 className="text-lg font-semibold text-white drop-shadow-md">
              Puzzle Game
            </h3>
          </div>
        </div>
      </div>

    );
  }

  // active games
  return (
    <div className="p-6 text-gray-100">
      <button
        onClick={() => setActiveGame(null)}
        className="mb-4 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded"
      >
        ← Back to Games
      </button>

      {activeGame === "sudoku" && (
        <>
          <Sudoku />
        </>
      )}

      {activeGame === "puzzle" && (
        <>
          <PuzzleGame />  
        </>
      )}


    </div>
  );
}
