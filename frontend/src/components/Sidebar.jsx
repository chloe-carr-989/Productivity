import { useMemo } from "react";

export default function Sidebar({ activeTab, setActiveTab }) {
  const schoolTabs = useMemo(
    () => [
      { id: "assignments", label: "Assignments" },
      { id: "stats", label: "Stats" },
      { id: "grades", label: "Grades" },
      { id: "start", label: "Start Session" },
      { id: "breaks", label: "Games" },
      { id: "gallery", label: "Gallery" },
    ],
    []
  );

  const spendingTabs = useMemo(
    () => [
      { id: "spending_overall", label: "Overall" },
      { id: "spending_by_week", label: "By week" },
      { id: "spending_add_data", label: "Add data" },
    ],
    []
  );

  return (
    <aside className="w-60 border-r h-full flex flex-col shadow-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-colors duration-300">
      <div className="text-xl font-bold p-5 border-b border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-100">
        Productivity
      </div>

      <nav className="flex-1">
        <div className="px-5 py-2 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
          School
        </div>

        {schoolTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`block w-full text-left px-5 py-2 transition rounded-md 
              ${
                activeTab === tab.id
                  ? "bg-gray-200 dark:bg-gray-700 font-semibold text-gray-900 dark:text-gray-100"
                  : "hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300"
              }`}
          >
            {tab.label}
          </button>
        ))}

        <div className="mt-3">
          <div className="px-5 py-2 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Spending tracker
          </div>

          {spendingTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`block w-full text-left px-5 py-2 transition rounded-md 
                ${
                  activeTab === tab.id
                    ? "bg-gray-200 dark:bg-gray-700 font-semibold text-gray-900 dark:text-gray-100"
                    : "hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300"
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </nav>
    </aside>
  );
}
