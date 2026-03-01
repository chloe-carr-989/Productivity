// AddData.jsx
import { useMemo, useState } from "react";

const EMPTY_DINING_SINGLE = { amount: "", date: "", place: "", items: "", notes: "" };
const EMPTY_GROCERY_SINGLE = { food: "", food_type: "", price: "", place: "", date: "", notes: "" };

function parseDiningBulkRows(text) {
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

function parseGroceryBulkRows(text) {
  const lines = (text || "")
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length);

  if (!lines.length) return { rows: [], errors: [] };

  const header = lines[0].toLowerCase();
  const hasHeader =
    header.includes("food") &&
    header.includes("type") &&
    header.includes("price") &&
    header.includes("place");

  const dataLines = hasHeader ? lines.slice(1) : lines;

  const rows = [];
  const errors = [];

  dataLines.forEach((line, idx) => {
    const parts = line.split("\t");

    if (parts.length < 4) {
      errors.push(`row ${idx + 1}: expected at least 4 columns (food, type, price, place)`);
      return;
    }

    const [foodRaw, typeRaw, priceRaw, placeRaw, dateRaw = "", notesRaw = ""] = parts;

    const food = String(foodRaw || "").trim();
    const food_type = String(typeRaw || "").trim();
    const price = parseFloat(String(priceRaw).replace(/[$,]/g, "").trim());
    const place = String(placeRaw || "").trim();
    const date = String(dateRaw || "").trim(); // optional
    const notes = String(notesRaw || "").trim();

    if (!food) errors.push(`row ${idx + 1}: missing food`);
    if (!food_type) errors.push(`row ${idx + 1}: missing type`);
    if (!Number.isFinite(price)) errors.push(`row ${idx + 1}: invalid price "${priceRaw}"`);
    if (!place) errors.push(`row ${idx + 1}: missing place`);

    rows.push({
      food,
      food_type,
      price: Number.isFinite(price) ? price : null,
      place,
      date: date || null, // backend defaults to today if null/empty
      notes,
    });
  });

  return { rows, errors };
}

async function postJson(url, payload) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    let msg = `request failed (${res.status})`;
    try {
      const data = await res.json();
      msg = data?.error || msg;
      if (data?.details?.length) msg += `: ${data.details[0]?.error || ""}`.trim();
    } catch {}
    throw new Error(msg);
  }

  return res.json().catch(() => ({}));
}

export default function AddData() {
  const [category, setCategory] = useState("groceries"); // "dining" | "groceries"
  const [mode, setMode] = useState("bulk"); // "single" | "bulk"

  const [diningSingle, setDiningSingle] = useState(EMPTY_DINING_SINGLE);
  const [grocerySingle, setGrocerySingle] = useState(EMPTY_GROCERY_SINGLE);

  const [diningBulkText, setDiningBulkText] = useState("");
  const [groceryBulkText, setGroceryBulkText] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const diningBulkParsed = useMemo(() => parseDiningBulkRows(diningBulkText), [diningBulkText]);
  const diningBulkValidRows = useMemo(
    () => diningBulkParsed.rows.filter((r) => r.amount !== null && r.date && r.place && r.items),
    [diningBulkParsed.rows]
  );

  const groceryBulkParsed = useMemo(() => parseGroceryBulkRows(groceryBulkText), [groceryBulkText]);
  const groceryBulkValidRows = useMemo(
    () => groceryBulkParsed.rows.filter((r) => r.food && r.food_type && r.price !== null && r.place),
    [groceryBulkParsed.rows]
  );

  const canSubmitDiningSingle = useMemo(() => {
    const amt = parseFloat(String(diningSingle.amount).replace(/[$,]/g, "").trim());
    return (
      Number.isFinite(amt) &&
      !!diningSingle.date.trim() &&
      !!diningSingle.place.trim() &&
      !!diningSingle.items.trim()
    );
  }, [diningSingle]);

  const canSubmitGrocerySingle = useMemo(() => {
    const price = parseFloat(String(grocerySingle.price).replace(/[$,]/g, "").trim());
    return (
      !!grocerySingle.food.trim() &&
      !!grocerySingle.food_type.trim() &&
      Number.isFinite(price) &&
      !!grocerySingle.place.trim()
    );
  }, [grocerySingle]);

  const submitSingle = async () => {
    setError("");
    setSuccess("");

    try {
      if (category === "dining") {
        const payload = {
          amount: parseFloat(String(diningSingle.amount).replace(/[$,]/g, "").trim()),
          date: diningSingle.date.trim(),
          place: diningSingle.place.trim(),
          items: diningSingle.items.trim(),
          notes: diningSingle.notes.trim(),
        };
        if (!Number.isFinite(payload.amount) || !payload.date || !payload.place || !payload.items) return;

        await postJson("http://localhost:5500/api/purchases/", payload);
        setDiningSingle(EMPTY_DINING_SINGLE);
        setSuccess("saved dining dollars purchase");
        return;
      }

      const payload = {
        food: grocerySingle.food.trim(),
        food_type: grocerySingle.food_type.trim(),
        price: parseFloat(String(grocerySingle.price).replace(/[$,]/g, "").trim()),
        place: grocerySingle.place.trim(),
        date: grocerySingle.date.trim() || null, // optional
        notes: grocerySingle.notes.trim(),
      };
      if (!payload.food || !payload.food_type || !Number.isFinite(payload.price) || !payload.place) return;

      await postJson("http://localhost:5500/api/purchases/groceries", payload);
      setGrocerySingle(EMPTY_GROCERY_SINGLE);
      setSuccess("saved grocery item");
    } catch (e) {
      setError(e?.message || "save failed");
    }
  };

  const submitBulk = async () => {
    setError("");
    setSuccess("");

    try {
      if (category === "dining") {
        if (!diningBulkValidRows.length) return;
        await postJson("http://localhost:5500/api/purchases/bulk", { rows: diningBulkValidRows });
        setDiningBulkText("");
        setSuccess(`saved ${diningBulkValidRows.length} dining dollars rows`);
        return;
      }

      if (!groceryBulkValidRows.length) return;
      await postJson("http://localhost:5500/api/purchases/groceries/bulk", { rows: groceryBulkValidRows });
      setGroceryBulkText("");
      setSuccess(`saved ${groceryBulkValidRows.length} grocery rows`);
    } catch (e) {
      setError(e?.message || "bulk save failed");
    }
  };

  const bulkStats =
    category === "dining"
      ? { parsed: diningBulkParsed, valid: diningBulkValidRows }
      : { parsed: groceryBulkParsed, valid: groceryBulkValidRows };

  return (
    <div className="max-w-5xl">
      <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-gray-100">Add Data</h2>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="inline-flex rounded border border-gray-300 dark:border-gray-600 overflow-hidden">
          <button
            onClick={() => setCategory("dining")}
            className={`px-4 py-2 text-sm ${
              category === "dining"
                ? "bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900"
                : "bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
            }`}
          >
            Dining Dollars
          </button>
          <button
            onClick={() => setCategory("groceries")}
            className={`px-4 py-2 text-sm border-l border-gray-300 dark:border-gray-600 ${
              category === "groceries"
                ? "bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900"
                : "bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
            }`}
          >
            Groceries
          </button>
        </div>

        <div className="inline-flex rounded border border-gray-300 dark:border-gray-600 overflow-hidden">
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

        {error && (
          <div className="text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
        {success && (
          <div className="text-sm text-green-700 dark:text-green-300">
            {success}
          </div>
        )}
      </div>

      {mode === "single" ? (
        <div className="bg-white dark:bg-gray-800 rounded shadow p-4">
          {category === "dining" ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <div className="md:col-span-1">
                  <label className="block text-sm text-gray-700 dark:text-gray-200 mb-1">Amount</label>
                  <input
                    value={diningSingle.amount}
                    onChange={(e) => setDiningSingle((s) => ({ ...s, amount: e.target.value }))}
                    placeholder="13.98"
                    className="w-full border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                  />
                </div>

                <div className="md:col-span-1">
                  <label className="block text-sm text-gray-700 dark:text-gray-200 mb-1">Date</label>
                  <input
                    type="date"
                    value={diningSingle.date}
                    onChange={(e) => setDiningSingle((s) => ({ ...s, date: e.target.value }))}
                    className="w-full border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="block text-sm text-gray-700 dark:text-gray-200 mb-1">Place</label>
                  <input
                    value={diningSingle.place}
                    onChange={(e) => setDiningSingle((s) => ({ ...s, place: e.target.value }))}
                    placeholder="Student exchange"
                    className="w-full border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm text-gray-700 dark:text-gray-200 mb-1">Items</label>
                  <input
                    value={diningSingle.items}
                    onChange={(e) => setDiningSingle((s) => ({ ...s, items: e.target.value }))}
                    placeholder="ice cream"
                    className="w-full border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="block text-sm text-gray-700 dark:text-gray-200 mb-1">Notes</label>
                  <input
                    value={diningSingle.notes}
                    onChange={(e) => setDiningSingle((s) => ({ ...s, notes: e.target.value }))}
                    placeholder="optional"
                    className="w-full border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                  />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-end">
                <button
                  disabled={!canSubmitDiningSingle}
                  onClick={submitSingle}
                  className={`px-4 py-2 rounded text-white ${
                    canSubmitDiningSingle ? "bg-blue-600 hover:bg-blue-700" : "bg-blue-300 cursor-not-allowed"
                  }`}
                >
                  Add
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-sm text-gray-700 dark:text-gray-200 mb-1">Food</label>
                  <input
                    value={grocerySingle.food}
                    onChange={(e) => setGrocerySingle((s) => ({ ...s, food: e.target.value }))}
                    placeholder="onions"
                    className="w-full border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm text-gray-700 dark:text-gray-200 mb-1">Type</label>
                  <input
                    value={grocerySingle.food_type}
                    onChange={(e) => setGrocerySingle((s) => ({ ...s, food_type: e.target.value }))}
                    placeholder="vegetables"
                    className="w-full border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                  />
                </div>

                <div className="md:col-span-1">
                  <label className="block text-sm text-gray-700 dark:text-gray-200 mb-1">Price</label>
                  <input
                    value={grocerySingle.price}
                    onChange={(e) => setGrocerySingle((s) => ({ ...s, price: e.target.value }))}
                    placeholder="2.19"
                    className="w-full border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                  />
                </div>

                <div className="md:col-span-1">
                  <label className="block text-sm text-gray-700 dark:text-gray-200 mb-1">Date</label>
                  <input
                    type="date"
                    value={grocerySingle.date}
                    onChange={(e) => setGrocerySingle((s) => ({ ...s, date: e.target.value }))}
                    className="w-full border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="block text-sm text-gray-700 dark:text-gray-200 mb-1">Place</label>
                  <input
                    value={grocerySingle.place}
                    onChange={(e) => setGrocerySingle((s) => ({ ...s, place: e.target.value }))}
                    placeholder="aldi"
                    className="w-full border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="block text-sm text-gray-700 dark:text-gray-200 mb-1">Notes</label>
                  <input
                    value={grocerySingle.notes}
                    onChange={(e) => setGrocerySingle((s) => ({ ...s, notes: e.target.value }))}
                    placeholder="optional"
                    className="w-full border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                  />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-end">
                <button
                  disabled={!canSubmitGrocerySingle}
                  onClick={submitSingle}
                  className={`px-4 py-2 rounded text-white ${
                    canSubmitGrocerySingle ? "bg-blue-600 hover:bg-blue-700" : "bg-blue-300 cursor-not-allowed"
                  }`}
                >
                  Add
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded shadow p-4">
          {category === "dining" ? (
            <p className="text-sm text-gray-700 dark:text-gray-200 mb-3">
              Paste rows (tab-separated). Header row optional:
              <span className="font-mono"> amount date place items notes</span>
            </p>
          ) : (
            <p className="text-sm text-gray-700 dark:text-gray-200 mb-3">
              Paste rows (tab-separated). Header row optional:
              <span className="font-mono"> food type price place</span>
              <span className="text-gray-500 dark:text-gray-400"> (optional: date, notes)</span>
            </p>
          )}

          <textarea
            value={category === "dining" ? diningBulkText : groceryBulkText}
            onChange={(e) => (category === "dining" ? setDiningBulkText(e.target.value) : setGroceryBulkText(e.target.value))}
            placeholder={
              category === "dining"
                ? "amount\tdate\tplace\titems\tnotes\n13.98\t2026-01-22\tStudent exchange\tice cream\t2 mint fudge"
                : "food\ttype\tprice\tplace\nonions\tvegetables\t2.19\taldi\ntomatoes\tvegetables\t3.29\taldi\nchicken\tprotein\t5.59\taldi"
            }
            className="w-full h-56 border border-gray-300 dark:border-gray-600 rounded p-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-mono text-sm"
          />

          <div className="mt-3 flex items-start justify-between gap-4">
            <div className="text-sm">
              <div className="text-gray-700 dark:text-gray-200">
                parsed: <span className="font-semibold">{bulkStats.parsed.rows.length}</span>
                {" · "}
                valid: <span className="font-semibold">{bulkStats.valid.length}</span>
              </div>

              {bulkStats.parsed.errors.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-red-700 dark:text-red-300">
                  {bulkStats.parsed.errors.slice(0, 6).map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                  {bulkStats.parsed.errors.length > 6 && <li>and {bulkStats.parsed.errors.length - 6} more</li>}
                </ul>
              )}
            </div>

            <button
              disabled={!bulkStats.valid.length}
              onClick={submitBulk}
              className={`px-4 py-2 rounded text-white ${
                bulkStats.valid.length ? "bg-blue-600 hover:bg-blue-700" : "bg-blue-300 cursor-not-allowed"
              }`}
            >
              Add {bulkStats.valid.length || ""} rows
            </button>
          </div>

          {bulkStats.valid.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full border-collapse text-sm">
                <thead>
                  {category === "dining" ? (
                    <tr className="bg-gray-100 dark:bg-gray-700 text-left">
                      <th className="p-2 border border-gray-300 dark:border-gray-600">Amount</th>
                      <th className="p-2 border border-gray-300 dark:border-gray-600">Date</th>
                      <th className="p-2 border border-gray-300 dark:border-gray-600">Place</th>
                      <th className="p-2 border border-gray-300 dark:border-gray-600">Items</th>
                      <th className="p-2 border border-gray-300 dark:border-gray-600">Notes</th>
                    </tr>
                  ) : (
                    <tr className="bg-gray-100 dark:bg-gray-700 text-left">
                      <th className="p-2 border border-gray-300 dark:border-gray-600">Food</th>
                      <th className="p-2 border border-gray-300 dark:border-gray-600">Type</th>
                      <th className="p-2 border border-gray-300 dark:border-gray-600">Price</th>
                      <th className="p-2 border border-gray-300 dark:border-gray-600">Place</th>
                      <th className="p-2 border border-gray-300 dark:border-gray-600">Date</th>
                      <th className="p-2 border border-gray-300 dark:border-gray-600">Notes</th>
                    </tr>
                  )}
                </thead>
                <tbody>
                  {(bulkStats.valid.slice(0, 10) || []).map((r, i) => (
                    category === "dining" ? (
                      <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">
                          {r.amount?.toFixed(2)}
                        </td>
                        <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">{r.date}</td>
                        <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">{r.place}</td>
                        <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">{r.items}</td>
                        <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">{r.notes}</td>
                      </tr>
                    ) : (
                      <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">{r.food}</td>
                        <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">{r.food_type}</td>
                        <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">
                          {Number.isFinite(r.price) ? r.price.toFixed(2) : ""}
                        </td>
                        <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">{r.place}</td>
                        <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">{r.date || ""}</td>
                        <td className="p-2 border border-gray-300 dark:border-gray-600 dark:text-gray-100">{r.notes || ""}</td>
                      </tr>
                    )
                  ))}
                  {bulkStats.valid.length > 10 && (
                    <tr>
                      <td
                        colSpan={category === "dining" ? 5 : 6}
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
