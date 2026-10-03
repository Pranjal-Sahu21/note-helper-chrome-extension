import React, { useEffect, useState } from "react";
import {
  Brain,
  Search,
  Highlighter,
  FileText,
  Sparkles,
  ExternalLink,
  Trash2,
  Globe,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { annotationStore } from "../storage/annotation-store";
import { noteStore } from "../storage/note-store";
import { Annotation } from "../types/annotation";
import { Note } from "../types/note";
import { extractDomain, formatDate, extractRoute } from "../lib/utils";

type TabType = "all" | "highlights" | "notes" | "summaries";

const COLOR_STYLES: Record<
  string,
  { bg: string; border: string; badgeBg: string; text: string; hoverBorder: string }
> = {
  yellow: {
    bg: "bg-yellow-500/10",
    border: "border-yellow-500",
    badgeBg: "bg-yellow-400",
    text: "text-yellow-400",
    hoverBorder: "hover:border-yellow-500/60",
  },
  green: {
    bg: "bg-green-500/10",
    border: "border-green-500",
    badgeBg: "bg-green-400",
    text: "text-green-400",
    hoverBorder: "hover:border-green-500/60",
  },
  blue: {
    bg: "bg-blue-500/10",
    border: "border-blue-500",
    badgeBg: "bg-blue-400",
    text: "text-blue-400",
    hoverBorder: "hover:border-blue-500/60",
  },
  pink: {
    bg: "bg-pink-500/10",
    border: "border-pink-500",
    badgeBg: "bg-pink-400",
    text: "text-pink-400",
    hoverBorder: "hover:border-pink-500/60",
  },
  orange: {
    bg: "bg-orange-500/10",
    border: "border-orange-500",
    badgeBg: "bg-orange-400",
    text: "text-orange-400",
    hoverBorder: "hover:border-orange-500/60",
  },
};

interface WebsiteGroup {
  domain: string;
  sampleUrl?: string;
  pageTitles: string[];
  annotations: Annotation[];
  notes: Note[];
  latestTimestamp: number;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const loadData = async () => {
    const annList = await annotationStore.getAll();
    const noteList = await noteStore.getAll();
    setAnnotations(annList.sort((a, b) => b.createdAt - a.createdAt));
    setNotes(noteList.sort((a, b) => b.createdAt - a.createdAt));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDeleteAnnotation = async (id: string) => {
    await annotationStore.delete(id);
    loadData();
  };

  const handleDeleteNote = async (id: string) => {
    await noteStore.delete(id);
    loadData();
  };

  const toggleGroupExpanded = (domain: string) => {
    setExpandedGroups((prev) => ({ ...prev, [domain]: !prev[domain] }));
  };

  // Global search filtering across text, notes, titles, URLs, colors, and date
  const q = searchQuery.toLowerCase().trim();

  const matchesSearch = (text?: string) =>
    text ? text.toLowerCase().includes(q) : false;

  const matchesDate = (timestamp: number) => {
    if (!q) return false;
    const formatted = formatDate(timestamp).toLowerCase();
    const iso = new Date(timestamp).toISOString().toLowerCase();
    return formatted.includes(q) || iso.includes(q);
  };

  const filteredAnnotations = annotations.filter(
    (item) =>
      !q ||
      matchesSearch(item.selectedText) ||
      matchesSearch(item.note) ||
      matchesSearch(item.pageTitle) ||
      matchesSearch(item.url) ||
      matchesSearch(item.color) ||
      matchesDate(item.createdAt),
  );

  const filteredNotes = notes.filter(
    (item) =>
      !q ||
      matchesSearch(item.content) ||
      matchesSearch(item.title) ||
      matchesSearch(item.url) ||
      matchesDate(item.createdAt),
  );

  // Group filtered content by domain / website
  const groupMap: Record<string, WebsiteGroup> = {};

  // 1. Group Annotations
  if (activeTab === "all" || activeTab === "highlights") {
    filteredAnnotations.forEach((item) => {
      const domain = extractDomain(item.url) || "Unknown Site";
      if (!groupMap[domain]) {
        groupMap[domain] = {
          domain,
          sampleUrl: item.url,
          pageTitles: [],
          annotations: [],
          notes: [],
          latestTimestamp: item.createdAt,
        };
      }
      if (
        item.pageTitle &&
        !groupMap[domain].pageTitles.includes(item.pageTitle)
      ) {
        groupMap[domain].pageTitles.push(item.pageTitle);
      }
      groupMap[domain].annotations.push(item);
      if (item.createdAt > groupMap[domain].latestTimestamp) {
        groupMap[domain].latestTimestamp = item.createdAt;
      }
    });
  }

  // 2. Group Notes
  if (activeTab === "all" || activeTab === "notes") {
    filteredNotes.forEach((item) => {
      const domain = item.url ? extractDomain(item.url) : "General Notes";
      if (!groupMap[domain]) {
        groupMap[domain] = {
          domain,
          sampleUrl: item.url,
          pageTitles: [],
          annotations: [],
          notes: [],
          latestTimestamp: item.createdAt,
        };
      }
      if (
        item.pageTitle &&
        !groupMap[domain].pageTitles.includes(item.pageTitle)
      ) {
        groupMap[domain].pageTitles.push(item.pageTitle);
      }
      groupMap[domain].notes.push(item);
      if (item.createdAt > groupMap[domain].latestTimestamp) {
        groupMap[domain].latestTimestamp = item.createdAt;
      }
    });
  }

  // Sort website groups by most recent activity timestamp
  const websiteGroups = Object.values(groupMap).sort(
    (a, b) => b.latestTimestamp - a.latestTimestamp,
  );

  const totalResultsCount = filteredAnnotations.length + filteredNotes.length;

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-200 font-normal flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-zinc-800 bg-zinc-900/80 backdrop-blur sticky top-0 z-10 px-8 py-5">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/icon.png" alt="WebMind Logo" className="w-12 h-12 rounded-md object-cover" />
            <h1 className="text-2xl font-normal tracking-tight text-white">
              WebMind Dashboard
            </h1>
          </div>

          {/* Global Search Bar */}
          <div className="relative w-96">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search text, notes, titles, URLs, colors, dates..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-10 pr-9 py-2 text-xs font-normal text-white focus:outline-none focus:border-blue-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-6xl mx-auto w-full flex-1 p-8">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-zinc-800 mb-6 pb-3">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2 rounded-md text-xs font-normal transition-colors ${
              activeTab === "all"
                ? "bg-blue-600/20 text-blue-300 border border-blue-500/40"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            All ({annotations.length + notes.length})
          </button>
          <button
            onClick={() => setActiveTab("highlights")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-normal transition-colors ${
              activeTab === "highlights"
                ? "bg-blue-600/20 text-blue-300 border border-blue-500/40"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Highlighter className="w-3.5 h-3.5 text-yellow-400" />
            Highlights ({annotations.length})
          </button>
          <button
            onClick={() => setActiveTab("notes")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-normal transition-colors ${
              activeTab === "notes"
                ? "bg-blue-600/20 text-blue-300 border border-blue-500/40"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-blue-400" />
            Notes ({notes.length})
          </button>
          <button
            onClick={() => setActiveTab("summaries")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-normal transition-colors ${
              activeTab === "summaries"
                ? "bg-blue-600/20 text-blue-300 border border-blue-500/40"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            Summaries (0)
          </button>
        </div>

        {/* Global Search Status Banner */}
        {searchQuery && (
          <div className="flex items-center justify-between bg-blue-950/40 border border-blue-800/50 rounded-lg px-4 py-2.5 mb-6 text-xs text-blue-300 font-normal">
            <span>
              Found <strong>{totalResultsCount}</strong> matching result
              {totalResultsCount !== 1 ? "s" : ""} across{" "}
              <strong>{websiteGroups.length}</strong> website group
              {websiteGroups.length !== 1 ? "s" : ""} for "
              <span className="text-white">{searchQuery}</span>"
            </span>
            <button
              onClick={() => setSearchQuery("")}
              className="text-xs text-blue-400 hover:text-white underline font-normal"
            >
              Clear search
            </button>
          </div>
        )}

        {/* Empty State */}
        {websiteGroups.length === 0 && activeTab !== "summaries" && (
          <div className="text-center py-20 border border-dashed border-zinc-800/80 rounded-xl bg-zinc-900/40">
            <img src="/icon.png" alt="WebMind Logo Empty State" className="w-16 h-16 opacity-50 mx-auto mb-3 rounded-md object-cover" />
            <h2 className="text-lg font-normal text-white mb-1">
              {searchQuery
                ? "No matching results found"
                : "No saved annotations yet"}
            </h2>
            <p className="text-xs text-zinc-400 font-normal">
              {searchQuery
                ? "Try searching for a different keyword, date, title, note, or website domain."
                : "Start highlighting text or saving notes across web pages to populate your knowledge layer."}
            </p>
          </div>
        )}

        {/* Website Grouped Sections */}
        {activeTab !== "summaries" &&
          websiteGroups.map((group) => {
            const totalGroupItems =
              group.annotations.length + group.notes.length;
            const isExpanded = !!expandedGroups[group.domain];

            // Limit items to 3 when not expanded (if group has > 3 items)
            let displayedAnnotations = group.annotations;
            let displayedNotes = group.notes;

            if (!isExpanded && totalGroupItems > 3) {
              displayedAnnotations = group.annotations.slice(0, 3);
              const remainingSlotCount = 3 - displayedAnnotations.length;
              displayedNotes =
                remainingSlotCount > 0
                  ? group.notes.slice(0, remainingSlotCount)
                  : [];
            }

            return (
              <div
                key={group.domain}
                className="bg-zinc-900/60 border border-zinc-800/90 rounded-xl p-6 mb-8 font-normal"
              >
                {/* Website Header */}
                <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4 mb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                      <Globe className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h2 className="text-base font-normal text-white tracking-tight">
                          {group.domain}
                        </h2>
                        <span className="text-[11px] bg-zinc-800 text-zinc-300 px-2 py-0.5 rounded-full font-normal">
                          {totalGroupItems} item{totalGroupItems !== 1 ? "s" : ""}
                        </span>
                      </div>
                      {group.pageTitles.length > 0 && (
                        <p className="text-xs text-zinc-400 font-normal truncate max-w-xl mt-0.5">
                          {group.pageTitles[0]}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Highlights Sub-list */}
                {displayedAnnotations.length > 0 && (
                  <div className="space-y-3 mb-4">
                    <h3 className="text-xs font-normal uppercase tracking-wider text-zinc-400 flex items-center gap-1.5 mb-2">
                      <Highlighter className="w-3.5 h-3.5 text-yellow-400" />
                      Highlights ({group.annotations.length})
                    </h3>
                    {displayedAnnotations.map((item) => {
                      const colorStyle =
                        COLOR_STYLES[item.color] || COLOR_STYLES.yellow;
                      return (
                        <div
                          key={item.id}
                          className={`bg-zinc-950/80 border border-zinc-800/80 rounded-lg p-4 transition-all ${colorStyle.hoverBorder} font-normal`}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-2 flex-1">
                              <p
                                className={`text-sm text-zinc-200 ${colorStyle.bg} border-l-2 ${colorStyle.border} pl-3 py-1.5 font-normal`}
                              >
                                "{item.selectedText}"
                              </p>
                              {item.note && (
                                <p className="text-xs text-blue-300 font-normal pl-3">
                                  📝 Note: {item.note}
                                </p>
                              )}
                              <div className="flex items-center gap-3 text-[11px] text-zinc-400 pt-1 font-normal flex-wrap">
                                <span className="flex items-center gap-1.5 capitalize">
                                  <span
                                    className={`w-2 h-2 rounded-full ${colorStyle.badgeBg}`}
                                  />
                                  {item.color || "yellow"}
                                </span>
                                {extractRoute(item.url) && (
                                  <>
                                    <span>•</span>
                                    <span className="truncate max-w-md" title={item.url}>
                                      {extractRoute(item.url)}
                                    </span>
                                  </>
                                )}
                                <span>•</span>
                                <span>{formatDate(item.createdAt)}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <a
                                href={`${item.url}#wm_hl=${item.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 text-zinc-400 hover:text-blue-400 transition-colors"
                                title="Jump to source page"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                              <button
                                onClick={() => handleDeleteAnnotation(item.id)}
                                className="p-1.5 text-zinc-400 hover:text-red-400 transition-colors"
                                title="Delete highlight"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Standalone Notes Sub-list */}
                {displayedNotes.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-normal uppercase tracking-wider text-zinc-400 flex items-center gap-1.5 mb-2">
                      <FileText className="w-3.5 h-3.5 text-blue-400" />
                      Notes ({group.notes.length})
                    </h3>
                    {displayedNotes.map((item) => (
                      <div
                        key={item.id}
                        className="bg-zinc-950/80 border border-zinc-800/80 rounded-lg p-4 transition-all hover:border-blue-500/60 font-normal"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-1 flex-1">
                            {item.title && (
                              <h4 className="text-sm font-normal text-white">
                                {item.title}
                              </h4>
                            )}
                            <p className="text-xs text-zinc-300 font-normal">
                              {item.content}
                            </p>
                            <div className="flex items-center gap-3 text-[11px] text-zinc-400 pt-2 font-normal flex-wrap">
                              {extractRoute(item.url) && (
                                <>
                                  <span className="truncate max-w-md" title={item.url}>
                                    {extractRoute(item.url)}
                                  </span>
                                  <span>•</span>
                                </>
                              )}
                              <span>{formatDate(item.createdAt)}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {item.url && (
                              <a
                                href={`${item.url}#wm_hl=${item.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 text-zinc-400 hover:text-blue-400 transition-colors"
                                title="Jump to source page"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            )}
                            <button
                              onClick={() => handleDeleteNote(item.id)}
                              className="p-1.5 text-zinc-400 hover:text-red-400 transition-colors"
                              title="Delete note"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Show More / Show Less Toggle Button */}
                {totalGroupItems > 3 && (
                  <div className="pt-4 border-t border-zinc-800/60 mt-4 flex justify-center">
                    <button
                      onClick={() => toggleGroupExpanded(group.domain)}
                      className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 font-normal py-1.5 px-4 rounded-md bg-zinc-900/80 border border-zinc-800 hover:border-blue-500/40 transition-colors"
                    >
                      {isExpanded ? (
                        <>
                          <span>Show Less</span>
                          <ChevronUp className="w-3.5 h-3.5" />
                        </>
                      ) : (
                        <>
                          <span>
                            Show More ({totalGroupItems - 3} more item
                            {totalGroupItems - 3 !== 1 ? "s" : ""})
                          </span>
                          <ChevronDown className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            );
          })}

        {/* Summaries Empty State */}
        {activeTab === "summaries" && (
          <div className="text-center py-20 border border-dashed border-zinc-800/80 rounded-xl bg-zinc-900/40">
            <Sparkles className="w-10 h-10 text-blue-500/50 mx-auto mb-3" />
            <h2 className="text-lg font-normal text-white mb-1">
              AI Summaries coming in Phase 8
            </h2>
          </div>
        )}
      </main>
    </div>
  );
}

