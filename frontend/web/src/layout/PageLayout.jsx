import DarkModeToggle from "../components/DarkModeToggle";

export default function PageLayout({ children }) {
  return (
    <div className="flex flex-col flex-1 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-colors duration-300">
      {/* top header bar */}
      {/* <header className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
          Dashboard
        </h2>
        <div className="flex items-center gap-3">
          <button className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1.5 rounded text-sm shadow-sm">
            + New
          </button>
          <DarkModeToggle />
        </div>
      </header> */}

      {/* main content area */}
      <main className="flex-1 overflow-auto p-6 bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
        {children}
      </main>
    </div>
  );
}
