export default function Header() {
  return (
    <header className="bg-white border-b px-6 py-3 flex justify-between items-center shadow-sm">
      <h2 className="text-lg font-semibold text-gray-700">Dashboard</h2>
      <button className="text-sm bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600">
        + New
      </button>
    </header>
  );
}
