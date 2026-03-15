"use client";

import { useState } from "react";
import { calculateSchedule, type DailyEntry } from "@/lib/calculator";

export default function Home() {
  const [drugName, setDrugName] = useState("Prednisone");
  const [startingDose, setStartingDose] = useState(60);
  const [reductionMg, setReductionMg] = useState(5);
  const [reductionInterval, setReductionInterval] = useState(2);
  const [pills25, setPills25] = useState(30);
  const [pills5, setPills5] = useState(60);
  const [schedule, setSchedule] = useState<DailyEntry[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  function handleGenerate() {
    const result = calculateSchedule({
      startingDoseMg: startingDose,
      reductionMg,
      reductionIntervalDays: reductionInterval,
      pills25mgInitial: pills25,
      pills5mgInitial: pills5,
    });
    setSchedule(result);
    setSaveStatus(null);
  }

  async function handleSaveToDb() {
    setSaving(true);
    setSaveStatus(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          drugName,
          startingDoseMg: startingDose,
          reductionMg,
          reductionIntervalDays: reductionInterval,
          pills25mgInitial: pills25,
          pills5mgInitial: pills5,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setSaveStatus(`Error: ${data.error}`);
      } else {
        const data = await res.json();
        setSaveStatus(`Saved to database (Session #${data.sessionId})`);
      }
    } catch (err) {
      setSaveStatus(
        `Connection error: ${err instanceof Error ? err.message : "Unknown error"}`
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-center mb-2">
        Tablet Weaning Calculator
      </h1>
      <p className="text-center text-gray-500 mb-8">
        Track dose reduction and pill consumption during medication weaning
      </p>

      {/* Input Form */}
      <div className="bg-white rounded-xl shadow p-6 mb-8">
        <h2 className="text-xl font-semibold mb-4">Weaning Parameters</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="block">
            <span className="text-sm font-medium text-gray-700">
              Drug Name
            </span>
            <input
              type="text"
              value={drugName}
              onChange={(e) => setDrugName(e.target.value)}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-gray-700">
              Starting Dose (mg)
            </span>
            <input
              type="number"
              min={5}
              value={startingDose}
              onChange={(e) => setStartingDose(Number(e.target.value))}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-gray-700">
              Reduction (mg)
            </span>
            <input
              type="number"
              min={1}
              value={reductionMg}
              onChange={(e) => setReductionMg(Number(e.target.value))}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-gray-700">
              Reduction Every N Days
            </span>
            <input
              type="number"
              min={1}
              value={reductionInterval}
              onChange={(e) => setReductionInterval(Number(e.target.value))}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-gray-700">
              25mg Pills (count)
            </span>
            <input
              type="number"
              min={0}
              value={pills25}
              onChange={(e) => setPills25(Number(e.target.value))}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-gray-700">
              5mg Pills (count)
            </span>
            <input
              type="number"
              min={0}
              value={pills5}
              onChange={(e) => setPills5(Number(e.target.value))}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </label>
        </div>

        <div className="mt-6 flex gap-3 flex-wrap">
          <button
            onClick={handleGenerate}
            className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition font-medium cursor-pointer"
          >
            Generate Schedule
          </button>
          {schedule && (
            <button
              onClick={handleSaveToDb}
              disabled={saving}
              className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 transition font-medium disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Saving..." : "Save to Database"}
            </button>
          )}
        </div>

        {saveStatus && (
          <p
            className={`mt-3 text-sm ${saveStatus.startsWith("Error") || saveStatus.startsWith("Connection") ? "text-red-600" : "text-green-600"}`}
          >
            {saveStatus}
          </p>
        )}
      </div>

      {/* Schedule Table */}
      {schedule && (
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold">
              Daily Weaning Schedule ({schedule.length} days)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Day</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Target Dose
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Dose Taken
                  </th>
                  <th className="px-4 py-3 text-center font-semibold">
                    25mg Used
                  </th>
                  <th className="px-4 py-3 text-center font-semibold">
                    5mg Used
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">
                    25mg Left
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">
                    5mg Left
                  </th>
                  <th className="px-4 py-3 text-left font-semibold">Note</th>
                </tr>
              </thead>
              <tbody>
                {schedule.map((entry) => (
                  <tr
                    key={entry.dayNumber}
                    className={`border-t border-gray-100 ${entry.note ? "bg-yellow-50" : entry.dayNumber % 2 === 0 ? "bg-gray-50" : ""}`}
                  >
                    <td className="px-4 py-2 font-medium">
                      Day {entry.dayNumber}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {entry.targetDoseMg} mg
                    </td>
                    <td className="px-4 py-2 text-right">
                      {entry.doseTakenMg} mg
                    </td>
                    <td className="px-4 py-2 text-center">
                      {entry.pills25mgUsed}
                    </td>
                    <td className="px-4 py-2 text-center">
                      {entry.pills5mgUsed}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {entry.pills25mgRemaining}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {entry.pills5mgRemaining}
                    </td>
                    <td className="px-4 py-2 text-xs text-yellow-700">
                      {entry.note || ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary */}
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
            <h3 className="font-semibold mb-2">Summary</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Total Days:</span>{" "}
                <span className="font-medium">{schedule.length}</span>
              </div>
              <div>
                <span className="text-gray-500">25mg Used:</span>{" "}
                <span className="font-medium">
                  {pills25 - (schedule.at(-1)?.pills25mgRemaining ?? 0)}
                </span>
              </div>
              <div>
                <span className="text-gray-500">5mg Used:</span>{" "}
                <span className="font-medium">
                  {pills5 - (schedule.at(-1)?.pills5mgRemaining ?? 0)}
                </span>
              </div>
              <div>
                <span className="text-gray-500">Total mg Consumed:</span>{" "}
                <span className="font-medium">
                  {schedule.reduce((sum, e) => sum + e.doseTakenMg, 0)} mg
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
