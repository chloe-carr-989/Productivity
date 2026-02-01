import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ScatterChart,
  Scatter,
  ResponsiveContainer,
  Legend,
} from "recharts";

export default function Stats() {
  const [data, setData] = useState([]);
  const [classes, setClasses] = useState([]);
  const [activeTab, setActiveTab] = useState("overall");

  useEffect(() => {
    const load = async () => {
      const res = await fetch("http://localhost:5500/api/classes");
      const classes = await res.json();
      setClasses(classes);

      const allAssignments = [];
      for (const c of classes) {
        const resA = await fetch(`http://localhost:5500/api/assignments/${c.id}`);
        const a = await resA.json();
        a.forEach((item) => {
          const dateOnly = item.time ? new Date(item.time).toISOString().split("T")[0] : null;
          allAssignments.push({
            ...item,
            class_name: c.name,
            time: dateOnly,
          });
        });
      }
      setData(allAssignments);
    };
    load();
  }, []);

  const colors = [
    "#3B82F6", "#10B981", "#F59E0B",
    "#EF4444", "#8B5CF6", "#EC4899",
  ];
  const colorMap = {};
  classes.forEach((c, i) => {
    colorMap[c.name] = colors[i % colors.length];
  });

  const sortedData = [...data].sort((a, b) => new Date(a.time) - new Date(b.time));
  const jitteredData = data.map((d) => ({
    ...d,
    _truePercent: d.percent,
    _trueTimeSpent: d.time_spent,
    time_spent:
      d.time_spent != null ? d.time_spent + (Math.random() - 0.5) * 0.49 : d.time_spent,
    percent:
      d.percent != null ? d.percent + (Math.random() - 0.5) * 0.4 : d.percent,
  }));

  const renderOverall = () => {
    // ensure all classes share the same aligned timeline
    const overallDates = [...new Set(sortedData.map((d) => d.time))].sort(
      (a, b) => new Date(a) - new Date(b)
    );

    // build aligned dataset for all classes
    const overallAlignedData = overallDates.map((date) => {
      const entry = { time: date };
      classes.forEach((c) => {
        const found = sortedData.find(
          (d) => d.class_name === c.name && d.time === date
        );
        entry[c.name] = found ? found.percent : null;
      });
      return entry;
    });

    return (
      <>
        {/* Line chart */}
        <div className="bg-white dark:bg-gray-900 p-4 rounded shadow mb-6">
          <h2 className="text-xl font-semibold mb-4">Grades Over Time (Overall)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={overallAlignedData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis
                dataKey="time"
                stroke="#9CA3AF"
                tickFormatter={(date) =>
                  date
                    ? new Date(date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })
                    : ""
                }
                domain={["dataMin", "dataMax"]}
                allowDuplicatedCategory={false}
                interval="preserveStartEnd"
                tickMargin={8}
                angle={-30}
                textAnchor="end"
              />
              <YAxis
                stroke="#9CA3AF"
                domain={["dataMin - 5", "dataMax + 5"]}
                allowDecimals={false}
                tickFormatter={(v) => `${v}%`}
              />
              <Legend
                verticalAlign="top"
                align="center"
                wrapperStyle={{ paddingBottom: 10 }}
              />

              {classes.map((c) => (
                <Line
                  key={c.id}
                  type="monotone"
                  dataKey={c.name}
                  name={c.name}
                  stroke={colorMap[c.name]}
                  strokeWidth={2}
                  dot={{ r: 5 }}
                  connectNulls={true}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>

        </div>

        {/* Scatter chart */}
        <div className="bg-white dark:bg-gray-900 p-4 rounded shadow">
          <h3 className="text-lg font-semibold mb-2">Percent vs. Time Spent (Overall)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis type="number" dataKey="time_spent" name="Time Spent" unit="mins" stroke="#9CA3AF" />
              <YAxis
                type="number"
                dataKey="percent"
                name="Percent"
                unit="%"
                stroke="#9CA3AF"
                domain={["dataMin - 5", "dataMax + 5"]}
                allowDecimals={false}
              />
              <Legend />
              {classes.map((c) => (
                <Scatter
                  key={c.id}
                  name={c.name}
                  data={jitteredData.filter(
                    (d) => d.class_name === c.name && d.time_spent != null && d.percent != null
                  )}
                  fill={colorMap[c.name]}
                  shape={(props) => <circle {...props} r={8} />}
                  fillOpacity={0.3}
                />
              ))}
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </>
    );
  };

  const renderClassTypeCharts = (className) => {
    const classData = data.filter((d) => d.class_name === className);
    const types = [...new Set(classData.map((a) => a.type).filter(Boolean))];
    // get full continuous date range for this class
    const minDate = new Date(Math.min(...classData.map(d => new Date(d.time))));
    const maxDate = new Date(Math.max(...classData.map(d => new Date(d.time))));
    const dayMs = 24 * 60 * 60 * 1000;
    const allDates = [];
    for (let d = new Date(minDate); d <= maxDate; d = new Date(d.getTime() + dayMs)) {
      allDates.push(d.toISOString().split("T")[0]);
    }

    // build date-aligned dataset for all types
    const alignedData = allDates.map((date) => {
      const entry = { time: date };
      types.forEach((t) => {
        const found = classData.find((a) => a.type === t && a.time === date);
        entry[t] = found ? found.percent : null;
      });
      return entry;
    });

    const jittered = classData.map((d) => ({
      ...d,
      _truePercent: d.percent,
      _trueTimeSpent: d.time_spent,
      time_spent:
        d.time_spent != null ? d.time_spent + (Math.random() - 0.5) * 0.49 : d.time_spent,
      percent:
        d.percent != null ? d.percent + (Math.random() - 0.5) * 0.4 : d.percent,
    }));

    const localColors = [
      "#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899",
    ];
    const colorMapType = {};
    types.forEach((t, i) => (colorMapType[t] = localColors[i % localColors.length]));

    

    return (
      <>
        {/* Line chart */}
        <div className="bg-white dark:bg-gray-900 p-4 rounded shadow mb-6">
          <h2 className="text-xl font-semibold mb-4">
            {className}: Grades Over Time by Type
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={alignedData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis
                dataKey="time"
                stroke="#9CA3AF"
                tickFormatter={(date) =>
                  date
                    ? new Date(date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })
                    : ""
                }
                domain={["dataMin", "dataMax"]}
                allowDuplicatedCategory={false}
                interval="preserveStartEnd"
                tickMargin={8}
                angle={-30}
                textAnchor="end"
              />

              <YAxis
                stroke="#9CA3AF"
                domain={["dataMin - 5", "dataMax + 5"]}
                tickFormatter={(val) => `${val}%`}
              />

              <Legend
                verticalAlign="top"
                align="center"
                wrapperStyle={{ paddingBottom: 10 }}
              />

              {types.map((t) => (
                <Line
                  key={t}
                  type="monotone"
                  dataKey={t}
                  name={t}
                  stroke={colorMapType[t]}
                  strokeWidth={2}
                  dot={{ r: 5 }}
                  activeDot={{ r: 7, stroke: "#F9FAFB", strokeWidth: 2 }}
                  connectNulls={true}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>

        </div>

        {/* Scatter chart */}
        <div className="bg-white dark:bg-gray-900 p-4 rounded shadow">
          <h3 className="text-lg font-semibold mb-2">
            {className}: Percent vs. Time Spent by Type
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis
                type="number"
                dataKey="time_spent"
                name="Time Spent"
                unit="mins"
                stroke="#9CA3AF"
              />
              <YAxis
                type="number"
                dataKey="percent"
                name="Percent"
                unit="%"
                stroke="#9CA3AF"
                domain={["dataMin - 5", "dataMax + 5"]}
                allowDecimals={false}
              />
              <Legend />
              {types.map((t) => (
                <Scatter
                  key={t}
                  name={t}
                  data={jittered.filter(
                    (d) => d.type === t && d.time_spent != null && d.percent != null
                  )}
                  fill={colorMapType[t]}
                  shape={(props) => <circle {...props} r={8} />}
                  fillOpacity={0.3}
                />
              ))}
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </>
    );
  };

  return (
    <div className="text-gray-900 dark:text-gray-100">
      <h2 className="text-2xl font-semibold mb-4">Stats</h2>

      {/* tabs */}
      <div className="flex border-b border-gray-300 dark:border-gray-700 mb-4">
        <button
          onClick={() => setActiveTab("overall")}
          className={`px-4 py-2 border-b-2 transition ${
            activeTab === "overall"
              ? "border-blue-500 text-blue-500 dark:text-blue-400 font-semibold"
              : "border-transparent hover:border-gray-300 dark:hover:border-gray-600 text-gray-600 dark:text-gray-300"
          }`}
        >
          Overall
        </button>
        {classes.map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveTab(c.name)}
            className={`px-4 py-2 border-b-2 transition ${
              activeTab === c.name
                ? "border-blue-500 text-blue-500 dark:text-blue-400 font-semibold"
                : "border-transparent hover:border-gray-300 dark:hover:border-gray-600 text-gray-600 dark:text-gray-300"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {activeTab === "overall"
        ? renderOverall()
        : renderClassTypeCharts(activeTab)}
    </div>
  );
}
