// AddData.jsx
import { useMemo, useState } from "react";

const EMPTY_SINGLE = { amount: "", date: "", place: "", items: "", notes: "" };

function parseBulkRows(text) {
  const lines = (text || "")
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length);

  if (!lines.length) return { rows: [], errors: [] };

  const header = lines[0].toLowerCase();
  const hasHeader =
    header.includes("amount") &&
    header.includes("date") &&
    header.includes("place") &&
    header.includes("items");

  const dataLines = hasHeader ? lines.slice(1) : lines;

  const rows = [];
  const errors = [];

  dataLines.forEach((line, idx) => {
    // expect tsv (copy/paste from google sheets)
    const parts = line.split("\t");
    if (parts.length < 4) {
      errors.push(`row ${idx + 1}: expected at least 4 columns (amount, date, place, items)`);
      return;
    }

    const [amountRaw, dateRaw, placeRaw, itemsRaw, notesRaw = ""] = parts;

    const amount = parseFloat(String(amountRaw).replace(/[$,]/g, "").trim());
    const date = String(dateRaw || "").trim();
    const place = String(placeRaw || "").trim();
    const items = String(itemsRaw || "").trim();
    const notes = String(notesRaw || "").trim();

    if (!Number.isFinite(amount)) errors.push(`row ${idx + 1}: invalid amount "${amountRaw}"`);
    if (!date) errors.push(`row ${idx + 1}: missing date`);
    if (!place) errors.push(`row ${idx + 1}: missing place`);
    if (!items) errors.push(`row ${idx + 1}: missing items`);

    rows.push({
      amount: Number.isFinite(amount) ? amount : null,
      date,
      place,
      items,
      notes,
    });
  });

  return { rows, errors };
}

export default function AddData({ onSubmitSingle, onSubmitBulk }) {
  const [mode, setMode] = useState("single"); // "single" | "bulk"
  const [single, setSingle] = useState(EMPTY_SINGLE);
  const [bulkText, setBulkText] = useState("");

  const bulkParsed = useMemo(() => parseBulkRows(bulkText), [bulkText]);
  const bulkValidRows = useMemo(
    () => bulkParsed.rows.filter((r) => r.amount !== null && r.date && r.place && r.items),
    [bulkParsed.rows]
  );

  const submitSingle = async () => {
    const payload = {
      amount: parseFloat(String(single.amount).replace(/[$,]/g, "").trim()),
      date: single.date.trim(),
      place: single.place.trim(),
      items: single.items.trim(),
      notes: single.notes.trim(),
    };

    if (!Number.isFinite(payload.amount)) return;
    if (!payload.date || !payload.place || !payload.items) return;

    if (onSubmitSingle) {
      await onSubmitSingle(payload);
    } else {
      // replace with your real endpoint
      console.warn("no onSubmitSingle provided; implement backend post here", payload);
    }

    setSingle(EMPTY_SINGLE);
  };

  const submitBulk = async () => {
    if (!bulkValidRows.length) return;

    if (onSubmitBulk) {
      await onSubmitBulk(bulkValidRows);
    } else {
      // replace with your real endpoint
      console.warn("no onSubmitBulk provided; implement backend post here", bulkValidRows);
    }

    setBulkText("");
  };

  const canSubmitSingle = useMemo(() => {
    const amt = parseFloat(String(single.amount).replace(/[$,]/g, "").trim());
    return (
      Number.isFinite(amt) &&
      !!single.date.trim() &&
      !!single.place.trim() &&
      !!single.items.trim()
    );
  }, [single]);

  return (
    <div className="max-w-5xl">
      <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
        Add Data
      </h2>

      <div className="inline-flex rounded border border-gray-300 dark:border-gray-600 overflow-hidden mb-4">
        <button
          onClick={() => setMode("single")}
          className={`px-4 py-2 text-sm ${
            mode === "single"
              ? "bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900"
              : "bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
          }`}
        >
          Single
        </button>
        <button
          onClick={() => setMode("bulk")}
          className={`px-4 py-2 text-sm border-l border-gray-300 dark:border-gray-600 ${
            mode === "bulk"
              ? "bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900"
              : "bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
          }`}
        >
          Bulk
        </button>
      </div>

      {mode === "single" ? (
        <div className="bg-white dark:bg-gray-800 rounded shadow p-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <div className="md:col-span-1">
              <label className="block text-sm text-gray-700 dark:text-gray-200 mb-1">Amount</label>
              <input
                value={single.amount}
                onChange={(e) => setSingle((s) => ({ ...s, amount: e.target.value }))}
                placeholder="13.98"
                className="w-full border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
              />
            </div>

            <div className="md:col-span-1">
              <label className="block text-sm text-gray-700 dark:text-gray-200 mb-1">Date</label>
              <input
                type="date"
                value={single.date}
                onChange={(e) => setSingle((s) => ({ ...s, date: e.target.value }))}
                className="w-full border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-sm text-gray-700 dark:text-gray-200 mb-1">Place</label>
              <input
                value={single.place}
                onChange={(e) => setSingle((s) => ({ ...s, place: e.target.value }))}
                placeholder="Student exchange"
                className="w-full border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm text-gray-700 dark:text-gray-200 mb-1">Items</label>
              <input
                value={single.items}
                onChange={(e) => setSingle((s) => ({ ...s, items: e.target.value }))}
                placeholder="ice cream"
                className="w-full border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-sm text-gray-700 dark:text-gray-200 mb-1">Notes</label>
              <input
                value={single.notes}
                onChange={(e) => setSingle((s) => ({ ...s, notes: e.target.value }))}
                placeholder="2 mint fudge"
                className="w-full border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
              />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-end">
            <button
              disabled={!canSubmitSingle}
              onClick={submitSingle}
              className={`px-4 py-2 rounded text-white ${
                canSubmitSingle
                  ? "bg-blue-600 hover:bg-blue-700"
                  : "bg-blue-300 cursor-not-allowed"
              }`}
            >
              Add
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded shadow p-4">
          <p className="text-sm text-gray-700 dark:text-gray-200 mb-3">
            Paste rows from Google Sheets (tab-separated). Header row optional:
            <span className="font-mono"> amount date place items notes</span>
          </p>

          <textarea
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={
              "amount\tdate\tplace\titems\tnotes\n" +
              "13.98\t2026-01-22\tStudent exchange\tice cream\t2 mint fudge\n" +
              "22.76\t2026-01-24\tTribe market\tsnacks\tyogurt covered pretzels, oatmeal, oreos"
            }
            className="w-full h-48 border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-mono text-sm"
          />

          <div className="mt-3 flex items-start justify-between gap-4">
            <div className="text-sm">
              <div className="text-gray-700 dark:text-gray-200">
                parsed: <span className="font-semibold">{bulkParsed.rows.length}</span>
                {" · "}
                valid: <span className="font-semibold">{bulkValidRows.length}</span>
              </div>
              {bulkParsed.errors.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-red-700 dark:text-red-300">
                  {bulkParsed.errors.slice(0, 6).map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                  {bulkParsed.errors.length > 6 && (
                    <li>and {bulkParsed.errors.length - 6} more</li>
                  )}
                </ul>
              )}
            </div>

            <button
              disabled={!bulkValidRows.length}
              onClick={submitBulk}
              className={`px-4 py-2 rounded text-white ${
                bulkValidRows.length
                  ? "bg-blue-600 hover:bg-blue-700"
                  : "bg-blue-300 cursor-not-allowed"
              }`}
            >
              Add {bulkValidRows.length || ""} rows
            </button>
          </div>

          {bulkValidRows.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-100 dark:bg-gray-700 text-left">
                    <th className="p-2 border border-gray-300 dark:border-gray-600">Amount</th>
                    <th className="p-2 border border-gray-300 dark:border-gray-600">Date</th>
                    <th className="p-2 border border-gray-300 dark:border-gray-600">Place</th>
                    <th className="p-2 border border-gray-300 dark:border-gray-600">Items</th>
                    <th className="p-2 border border-gray-300 dark:border-gray-600">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {bulkValidRows.slice(0, 10).map((r, i) => (
                    <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">
                        {r.amount?.toFixed(2)}
                      </td>
                      <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">
                        {r.date}
                      </td>
                      <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">
                        {r.place}
                      </td>
                      <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">
                        {r.items}
                      </td>
                      <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">
                        {r.notes}
                      </td>
                    </tr>
                  ))}
                  {bulkValidRows.length > 10 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="p-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300"
                      >
                        showing first 10 rows
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
