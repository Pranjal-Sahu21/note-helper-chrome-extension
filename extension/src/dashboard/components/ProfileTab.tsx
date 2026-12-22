import React from "react";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Filler,
} from "chart.js";
import { Doughnut, Bar, Line } from "react-chartjs-2";
import { formatDate } from "../../lib/utils";
import {
  DailyActivityPoint,
  SiteStat,
  SummaryModeCounts,
  TabType,
} from "../types";

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Filler,
);

interface ProfileTabProps {
  allSiteStats: SiteStat[];
  annotationsCount: number;
  notesCount: number;
  summariesCount: number;
  dailyActivity: DailyActivityPoint[];
  summaryModeCounts: SummaryModeCounts;
  onSelectTab: (tab: TabType) => void;
  onSetSearchQuery: (query: string) => void;
}

export function ProfileTab({
  allSiteStats,
  annotationsCount,
  notesCount,
  summariesCount,
  dailyActivity,
  summaryModeCounts,
  onSelectTab,
  onSetSearchQuery,
}: ProfileTabProps) {
  const hasAnyItems = annotationsCount > 0 || notesCount > 0 || summariesCount > 0;

  return (
    <div className="space-y-6">
      {/* Top Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 border-l-4 border-l-blue-800 rounded-xl px-5 py-4 shadow-sm flex flex-col justify-between">
          <p className="text-4xl font-semibold tabular-nums tracking-tight text-zinc-950">
            {allSiteStats.length}
          </p>
          <p className="text-xs text-zinc-500 mt-1.5">Total Sites</p>
        </div>
        <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 border-l-4 border-l-blue-600 rounded-xl px-5 py-4 shadow-sm flex flex-col justify-between">
          <p className="text-4xl font-semibold tabular-nums tracking-tight text-zinc-950">
            {annotationsCount}
          </p>
          <p className="text-xs text-zinc-500 mt-1.5">Highlights</p>
        </div>
        <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 border-l-4 border-l-blue-500 rounded-xl px-5 py-4 shadow-sm flex flex-col justify-between">
          <p className="text-4xl font-semibold tabular-nums tracking-tight text-zinc-950">
            {notesCount}
          </p>
          <p className="text-xs text-zinc-500 mt-1.5">Notes</p>
        </div>
        <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 border-l-4 border-l-blue-400 rounded-xl px-5 py-4 shadow-sm flex flex-col justify-between">
          <p className="text-4xl font-semibold tabular-nums tracking-tight text-zinc-950">
            {summariesCount}
          </p>
          <p className="text-xs text-zinc-500 mt-1.5">AI Summaries</p>
        </div>
      </div>

      {/* Charts */}
      {hasAnyItems && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-xl p-5 shadow-sm flex flex-col">
            <h3 className="text-sm text-zinc-950 mb-4">Items by Type</h3>
            <div className="flex-1 flex items-center justify-center max-h-64">
              <Doughnut
                data={{
                  labels: ["Highlights", "Notes", "AI Summaries"],
                  datasets: [
                    {
                      data: [annotationsCount, notesCount, summariesCount],
                      backgroundColor: ["#1e40af", "#2563eb", "#60a5fa"],
                      borderColor: "#ffffff",
                      borderWidth: 2,
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  cutout: "65%",
                  onClick: (_event, elements) => {
                    if (!elements.length) return;
                    const idx = elements[0].index;
                    const tabMap: TabType[] = ["highlights", "notes", "summaries"];
                    if (tabMap[idx]) {
                      onSetSearchQuery("");
                      onSelectTab(tabMap[idx]);
                    }
                  },
                  plugins: {
                    legend: {
                      position: "bottom",
                      labels: {
                        color: "#52525b",
                        boxWidth: 10,
                        padding: 14,
                        font: { size: 11 },
                      },
                    },
                  },
                }}
              />
            </div>
          </div>

          <div className="lg:col-span-2 bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-xl p-5 shadow-sm flex flex-col">
            <h3 className="text-sm text-zinc-950 mb-4">
              Activity by Site (Top {Math.min(allSiteStats.length, 8)})
            </h3>
            <div className="flex-1 min-h-[240px]">
              <Bar
                data={{
                  labels: allSiteStats.slice(0, 8).map((s) =>
                    s.domain.length > 22 ? s.domain.slice(0, 20) + "…" : s.domain,
                  ),
                  datasets: [
                    {
                      label: "Highlights",
                      data: allSiteStats.slice(0, 8).map((s) => s.highlights),
                      backgroundColor: "#1e40af",
                      borderRadius: 4,
                    },
                    {
                      label: "Notes",
                      data: allSiteStats.slice(0, 8).map((s) => s.notes),
                      backgroundColor: "#2563eb",
                      borderRadius: 4,
                    },
                    {
                      label: "Summaries",
                      data: allSiteStats.slice(0, 8).map((s) => s.summaries),
                      backgroundColor: "#60a5fa",
                      borderRadius: 4,
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  onClick: (_event, elements) => {
                    if (!elements.length) return;
                    const { index, datasetIndex } = elements[0];
                    const site = allSiteStats[index];
                    if (!site) return;
                    const tabMap: TabType[] = ["highlights", "notes", "summaries"];
                    onSetSearchQuery(site.domain);
                    onSelectTab(tabMap[datasetIndex] || "all");
                  },
                  scales: {
                    x: {
                      stacked: true,
                      grid: { display: false },
                      ticks: { color: "#52525b", font: { size: 11 } },
                    },
                    y: {
                      stacked: true,
                      beginAtZero: true,
                      ticks: {
                        stepSize: 1,
                        color: "#71717a",
                        font: { size: 11 },
                      },
                      grid: { color: "#e4e4e7" },
                    },
                  },
                  plugins: {
                    legend: {
                      position: "bottom",
                      labels: {
                        color: "#52525b",
                        boxWidth: 10,
                        padding: 14,
                        font: { size: 11 },
                      },
                    },
                  },
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Activity Over Time (Last 7 Days) + Summary Modes */}
      {hasAnyItems && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-xl p-5 shadow-sm flex flex-col">
            <h3 className="text-sm text-zinc-950 mb-4">
              Activity Over Time (Last 7 Days)
            </h3>
            <div className="flex-1 min-h-[220px]">
              <Line
                data={{
                  labels: dailyActivity.map((d) => d.label),
                  datasets: [
                    {
                      label: "Saved Items",
                      data: dailyActivity.map((d) => d.count),
                      borderColor: "#2563eb",
                      backgroundColor: "rgba(37, 99, 235, 0.12)",
                      fill: true,
                      tension: 0.35,
                      pointRadius: 3,
                      pointBackgroundColor: "#2563eb",
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    x: {
                      grid: { display: false },
                      ticks: { color: "#52525b", font: { size: 11 } },
                    },
                    y: {
                      beginAtZero: true,
                      ticks: {
                        stepSize: 1,
                        color: "#71717a",
                        font: { size: 11 },
                      },
                      grid: { color: "#e4e4e7" },
                    },
                  },
                  plugins: {
                    legend: { display: false },
                  },
                }}
              />
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-xl p-5 shadow-sm flex flex-col">
            <h3 className="text-sm text-zinc-950 mb-4">Summary Modes Used</h3>
            {summariesCount === 0 ? (
              <div className="flex-1 flex items-center justify-center text-xs text-zinc-500">
                No summaries yet
              </div>
            ) : (
              <div className="flex-1 min-h-[220px]">
                <Bar
                  data={{
                    labels: ["Quick", "Detailed", "Study", "Simple"],
                    datasets: [
                      {
                        label: "Summaries",
                        data: [
                          summaryModeCounts.quick,
                          summaryModeCounts.detailed,
                          summaryModeCounts.study,
                          summaryModeCounts.simple,
                        ],
                        backgroundColor: ["#1e40af", "#2563eb", "#3b82f6", "#93c5fd"],
                        borderRadius: 6,
                      },
                    ],
                  }}
                  options={{
                    indexAxis: "y" as const,
                    responsive: true,
                    maintainAspectRatio: false,
                    onClick: (_event, elements) => {
                      if (!elements.length) return;
                      const modes = ["quick", "detailed", "study", "simple"];
                      const mode = modes[elements[0].index];
                      if (mode) {
                        onSetSearchQuery(mode);
                        onSelectTab("summaries");
                      }
                    },
                    scales: {
                      x: {
                        beginAtZero: true,
                        ticks: {
                          stepSize: 1,
                          color: "#71717a",
                          font: { size: 11 },
                        },
                        grid: { color: "#e4e4e7" },
                      },
                      y: {
                        grid: { display: false },
                        ticks: { color: "#52525b", font: { size: 11 } },
                      },
                    },
                    plugins: {
                      legend: { display: false },
                    },
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Per-Site Breakdown Table */}
      <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-xl overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-zinc-200/80 flex items-center justify-between">
          <h2 className="text-sm text-zinc-950">Sites Breakdown</h2>
          <span className="text-xs text-zinc-500">
            {allSiteStats.length} site{allSiteStats.length !== 1 ? "s" : ""}
          </span>
        </div>

        {allSiteStats.length === 0 ? (
          <div className="p-10 text-center text-xs text-zinc-500">
            No sites saved yet. Highlight text, add notes, or summarize a page to see your stats here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200/80 text-zinc-500 bg-zinc-50/60">
                  <th className="px-5 py-3 font-normal">Site</th>
                  <th className="px-4 py-3 font-normal text-right">Highlights</th>
                  <th className="px-4 py-3 font-normal text-right">Notes</th>
                  <th className="px-4 py-3 font-normal text-right">Summaries</th>
                  <th className="px-4 py-3 font-normal text-right">Total</th>
                  <th className="px-5 py-3 font-normal text-right">Last Saved</th>
                </tr>
              </thead>
              <tbody>
                {allSiteStats.map((site) => (
                  <tr
                    key={site.domain}
                    onClick={() => {
                      onSetSearchQuery(site.domain);
                      onSelectTab("all");
                    }}
                    className="border-b border-zinc-200/60 last:border-b-0 hover:bg-blue-50/50 cursor-pointer transition-colors"
                    title={`View items from ${site.domain}`}
                  >
                    <td className="px-5 py-3.5">
                      <p className="text-zinc-950 truncate max-w-xs">{site.domain}</p>
                      {site.routes.length > 1 ? (
                        <p
                          className="text-[11px] text-zinc-500 truncate max-w-xs mt-0.5"
                          title={
                            site.titles.length > 0
                              ? site.titles.join("\n")
                              : site.routes.join("\n")
                          }
                        >
                          {site.routes.length} pages
                          {site.titles.length > 0
                            ? ` · ${site.titles.slice(0, 2).join(", ")}${
                                site.titles.length > 2
                                  ? ` +${site.titles.length - 2} more`
                                  : ""
                              }`
                            : ""}
                        </p>
                      ) : (
                        site.title && (
                          <p className="text-[11px] text-zinc-500 truncate max-w-xs mt-0.5">
                            {site.title}
                          </p>
                        )
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right text-zinc-700">{site.highlights}</td>
                    <td className="px-4 py-3.5 text-right text-zinc-700">{site.notes}</td>
                    <td className="px-4 py-3.5 text-right text-zinc-700">{site.summaries}</td>
                    <td className="px-4 py-3.5 text-right text-blue-700">{site.total}</td>
                    <td className="px-5 py-3.5 text-right text-zinc-500">
                      {formatDate(site.lastActive)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
