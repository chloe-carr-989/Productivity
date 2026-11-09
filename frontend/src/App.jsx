import { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import PageLayout from "./layout/PageLayout";
import Assignments from "./pages/Assignments";
import Stats from "./pages/Stats";
import Grades from "./pages/Grades";
import StartSession from "./pages/StartSession";
import Breaks from "./pages/Breaks";
import Gallery from "./pages/Gallery";
import SpendingOverall from "./pages/spending/Overall";
import SpendingByWeek from "./pages/spending/ByWeek";
import SpendingAddData from "./pages/spending/AddData";
import TodoLists from "./pages/TodoLists";



export default function App() {
  const [activeTab, setActiveTab] = useState(
    localStorage.getItem("activeTab") || "stats"
  );
  const [isStudying, setIsStudying] = useState(false);

  useEffect(() => {
    localStorage.setItem("activeTab", activeTab);
  }, [activeTab]);

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900 transition-colors duration-300">
      {!isStudying && <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />}
      <PageLayout>
        {activeTab === "assignments" && <Assignments />}
        {activeTab === "stats" && <Stats />}
        {activeTab === "grades" && <Grades />}
        {activeTab === "start" && (
          <StartSession setIsStudying={setIsStudying} isStudying={isStudying} />
        )}
        {activeTab === "breaks" && <Breaks />}
        {activeTab === "gallery" && <Gallery />}

        {activeTab === "todos" && <TodoLists />}
        {activeTab === "spending_overall" && <SpendingOverall />}
        {activeTab === "spending_by_week" && <SpendingByWeek />}
        {activeTab === "spending_add_data" && <SpendingAddData />}


      </PageLayout>
    </div>
  );
}
