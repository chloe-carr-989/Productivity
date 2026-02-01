export default function Sidebar({ activeTab, setActiveTab }) {
  const tabs = [
    { id: "stats", label: "Stats" },
    { id: "grades", label: "Grades" },
    { id: "start", label: "Start Session" },
    { id: "breaks", label: "Games" },
    { id: "gallery", label: "Gallery" },

  ];

  return (
    <aside className="w-60 border-r h-full flex flex-col shadow-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-colors duration-300">
      <h1 className="text-xl font-bold p-5 border-b border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-100">
        Productivity
      </h1>

      <nav className="flex-1">
        {tabs.map((tab) => (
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
      </nav>

    </aside>
  );
}
