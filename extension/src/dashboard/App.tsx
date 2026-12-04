import React, { useEffect, useState } from "react";
import {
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
  ChevronRight,
  Download,
  Copy,
  Check,
} from "lucide-react";
import { annotationStore } from "../storage/annotation-store";
import { noteStore } from "../storage/note-store";
import { summaryStore } from "../storage/summary-store";
import { Annotation } from "../types/annotation";
import { Note } from "../types/note";
import { Summary } from "../types/summary";
import { extractDomain, formatDate, extractRoute } from "../lib/utils";
import { MarkdownRenderer } from "../components/MarkdownRenderer";

type TabType = "all" | "highlights" | "notes" | "summaries";

const COLOR_STYLES: Record<
  string,
  { bg: string; border: string; badgeBg: string; text: string; hoverBorder: string }
> = {
  yellow: {
    bg: "bg-yellow-100/80",
    border: "border-yellow-500",
    badgeBg: "bg-yellow-500",
    text: "text-yellow-800",
    hoverBorder: "hover:border-yellow-600",
  },
  green: {
    bg: "bg-green-100/70",
    border: "border-green-600",
    badgeBg: "bg-green-600",
    text: "text-green-800",
    hoverBorder: "hover:border-green-600",
  },
  blue: {
    bg: "bg-blue-100/70",
    border: "border-blue-600",
    badgeBg: "bg-blue-600",
    text: "text-blue-800",
    hoverBorder: "hover:border-blue-600",
  },
  pink: {
    bg: "bg-pink-100/70",
    border: "border-pink-600",
    badgeBg: "bg-pink-600",
    text: "text-pink-800",
    hoverBorder: "hover:border-pink-600",
  },
  orange: {
    bg: "bg-orange-100/70",
    border: "border-orange-500",
    badgeBg: "bg-orange-500",
    text: "text-orange-800",
    hoverBorder: "hover:border-orange-600",
  },
};

interface WebsiteGroup {
  domain: string;
  sampleUrl?: string;
  pageTitles: string[];
  annotations: Annotation[];
  notes: Note[];
  summaries: Summary[];
  latestTimestamp: number;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [summaries, setSummaries] = useState<Summary[]>([]);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [expandedSummaries, setExpandedSummaries] = useState<Record<string, boolean>>({});
  const [copiedDomain, setCopiedDomain] = useState<string | null>(null);

  const loadData = async () => {
    const annList = await annotationStore.getAll();
    const noteList = await noteStore.getAll();
    const sumList = await summaryStore.getAll();
    setAnnotations(annList.sort((a, b) => b.createdAt - a.createdAt));
    setNotes(noteList.sort((a, b) => b.createdAt - a.createdAt));
    setSummaries(sumList.sort((a, b) => b.createdAt - a.createdAt));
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

  const handleDeleteSummary = async (id: string) => {
    await summaryStore.delete(id);
    loadData();
  };

  const toggleSummaryExpanded = (id: string) => {
    setExpandedSummaries((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const buildSiteMarkdown = (group: WebsiteGroup): string => {
    const lines: string[] = [
      `# ${group.domain}`,
      "",
      `Exported from PageGist on ${formatDate(Date.now())}`,
      "",
    ];

    if (group.annotations.length > 0) {
      lines.push("## Highlights", "");
      group.annotations.forEach((a) => {
        lines.push(`> "${a.selectedText}"`);
        if (a.note) lines.push(`> — *Note:* ${a.note}`);
        lines.push(
          `> *Source:* ${a.url} (${formatDate(a.createdAt)})`,
          "",
        );
      });
    }

    if (group.notes.length > 0) {
      lines.push("## Notes", "");
      group.notes.forEach((n) => {
        if (n.title) lines.push(`### ${n.title}`);
        lines.push(n.content, "");
        if (n.url) lines.push(`*Source:* ${n.url} (${formatDate(n.createdAt)})`, "");
      });
    }

    if (group.summaries.length > 0) {
      lines.push("## AI Summaries", "");
      group.summaries.forEach((s) => {
        const heading = s.pageTitle
          ? `### ${s.pageTitle} (${s.mode})`
          : `### ${s.mode.toUpperCase()} Summary`;
        lines.push(heading, "", s.content, "");
        if (s.url) lines.push(`*Source:* ${s.url} (${formatDate(s.createdAt)})`, "");
      });
    }

    return lines.join("\n").trim() + "\n";
  };

  const handleDownloadSiteMarkdown = (group: WebsiteGroup) => {
    const md = buildSiteMarkdown(group);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeDomain = group.domain.replace(/[^a-zA-Z0-9.-]/g, "_");
    a.href = url;
    a.download = `${safeDomain}-pagegist.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopySiteMarkdown = async (group: WebsiteGroup) => {
    const md = buildSiteMarkdown(group);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedDomain(group.domain);
      setTimeout(() => setCopiedDomain(null), 2000);
    } catch {
      // Fallback if clipboard permission is unavailable
      handleDownloadSiteMarkdown(group);
    }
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

  const filteredSummaries = summaries.filter(
    (item) =>
      !q ||
      matchesSearch(item.content) ||
      matchesSearch(item.pageTitle) ||
      matchesSearch(item.url) ||
      matchesSearch(item.mode) ||
      matchesDate(item.createdAt),
  );

  // Group filtered content by domain / website
  const groupMap: Record<string, WebsiteGroup> = {};

  const ensureGroup = (domain: string, url?: string): WebsiteGroup => {
    if (!groupMap[domain]) {
      groupMap[domain] = {
        domain,
        sampleUrl: url,
        pageTitles: [],
        annotations: [],
        notes: [],
        summaries: [],
        latestTimestamp: 0,
      };
    }
    return groupMap[domain];
  };

  // 1. Group Annotations
  if (activeTab === "all" || activeTab === "highlights") {
    filteredAnnotations.forEach((item) => {
      const domain = extractDomain(item.url) || "Unknown Site";
      const group = ensureGroup(domain, item.url);
      if (item.pageTitle && !group.pageTitles.includes(item.pageTitle)) {
        group.pageTitles.push(item.pageTitle);
      }
      group.annotations.push(item);
      if (item.createdAt > group.latestTimestamp) {
        group.latestTimestamp = item.createdAt;
      }
    });
  }

  // 2. Group Notes
  if (activeTab === "all" || activeTab === "notes") {
    filteredNotes.forEach((item) => {
      const domain = item.url ? extractDomain(item.url) : "General Notes";
      const group = ensureGroup(domain, item.url);
      if (item.pageTitle && !group.pageTitles.includes(item.pageTitle)) {
        group.pageTitles.push(item.pageTitle);
      }
      group.notes.push(item);
      if (item.createdAt > group.latestTimestamp) {
        group.latestTimestamp = item.createdAt;
      }
    });
  }

  // 3. Group Summaries
  if (activeTab === "all" || activeTab === "summaries") {
    filteredSummaries.forEach((item) => {
      const domain = item.url ? extractDomain(item.url) : "Unknown Site";
      const group = ensureGroup(domain, item.url);
      if (item.pageTitle && !group.pageTitles.includes(item.pageTitle)) {
        group.pageTitles.push(item.pageTitle);
      }
      group.summaries.push(item);
      if (item.createdAt > group.latestTimestamp) {
        group.latestTimestamp = item.createdAt;
      }
    });
  }

  // Sort website groups by most recent activity timestamp
  const websiteGroups = Object.values(groupMap).sort(
    (a, b) => b.latestTimestamp - a.latestTimestamp,
  );

  const totalResultsCount =
    filteredAnnotations.length + filteredNotes.length + filteredSummaries.length;

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-zinc-800 font-normal flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-zinc-200 bg-white/90 backdrop-blur sticky top-0 z-10 px-8 py-5">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/icon.svg" alt="PageGist Logo" className="w-7 h-7 rounded-md object-cover" />
            <h1 className="text-2xl font-normal tracking-tight text-zinc-950">
              PageGist Dashboard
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
              className="w-full bg-zinc-50 border border-zinc-200 rounded-lg pl-10 pr-9 py-2 text-xs font-normal text-zinc-900 focus:outline-none focus:border-blue-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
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
        <div className="flex items-center gap-2 border-b border-blue-400/70 mb-6 pb-3">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2 rounded-md text-xs font-normal transition-colors ${
              activeTab === "all"
                ? "bg-blue-100/80 text-blue-800 border border-blue-400"
                : "text-zinc-600 hover:text-zinc-950"
            }`}
          >
            All ({annotations.length + notes.length + summaries.length})
          </button>
          <button
            onClick={() => setActiveTab("highlights")}
            className={`px-4 py-2 rounded-md text-xs font-normal transition-colors ${
              activeTab === "highlights"
                ? "bg-blue-100/80 text-blue-800 border border-blue-400"
                : "text-zinc-600 hover:text-zinc-950"
            }`}
          >
            Highlights ({annotations.length})
          </button>
          <button
            onClick={() => setActiveTab("notes")}
            className={`px-4 py-2 rounded-md text-xs font-normal transition-colors ${
              activeTab === "notes"
                ? "bg-blue-100/80 text-blue-800 border border-blue-400"
                : "text-zinc-600 hover:text-zinc-950"
            }`}
          >
            Notes ({notes.length})
          </button>
          <button
            onClick={() => setActiveTab("summaries")}
            className={`px-4 py-2 rounded-md text-xs font-normal transition-colors ${
              activeTab === "summaries"
                ? "bg-blue-100/80 text-blue-800 border border-blue-400"
                : "text-zinc-600 hover:text-zinc-950"
            }`}
          >
            Summaries ({summaries.length})
          </button>
        </div>

        {/* Global Search Status Banner */}
        {searchQuery && (
          <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 mb-6 text-xs text-blue-700 font-normal">
            <span>
              Found <strong>{totalResultsCount}</strong> matching result
              {totalResultsCount !== 1 ? "s" : ""} across{" "}
              <strong>{websiteGroups.length}</strong> website group
              {websiteGroups.length !== 1 ? "s" : ""} for "
              <span className="text-zinc-950">{searchQuery}</span>"
            </span>
            <button
              onClick={() => setSearchQuery("")}
              className="text-xs text-blue-600 hover:text-blue-800 underline font-normal"
            >
              Clear search
            </button>
          </div>
        )}

        {/* Empty State */}
        {websiteGroups.length === 0 && (
          <div className="text-center py-20 border border-dashed border-zinc-300/80 rounded-xl bg-white/75 backdrop-blur-sm">
            <img src="/icon.svg" alt="PageGist Logo Empty State" className="w-16 h-16 opacity-60 mx-auto mb-3 rounded-md object-cover" />
            <h2 className="text-lg font-normal text-zinc-950 mb-1">
              {searchQuery
                ? "No matching results found"
                : activeTab === "summaries"
                  ? "No saved AI summaries yet"
                  : "No saved annotations yet"}
            </h2>
            <p className="text-xs text-zinc-500 font-normal">
              {searchQuery
                ? "Try searching for a different keyword, date, title, note, or website domain."
                : activeTab === "summaries"
                  ? "Open the PageGist popup on any webpage and click Summarize Page to generate your first summary."
                  : "Start highlighting text, saving notes, or generating summaries across web pages to populate your knowledge layer."}
            </p>
          </div>
        )}

        {/* Website Grouped Sections */}
        {websiteGroups.map((group, index) => {
            const totalGroupItems =
              group.annotations.length + group.notes.length + group.summaries.length;
            const isExpanded = !!expandedGroups[group.domain];

            // Limit items to 3 when not expanded (if group has > 3 items)
            let displayedAnnotations = group.annotations;
            let displayedNotes = group.notes;
            let displayedSummaries = group.summaries;

            if (!isExpanded && totalGroupItems > 3) {
              displayedAnnotations = group.annotations.slice(0, 3);
              const afterAnnotations = Math.max(0, 3 - displayedAnnotations.length);
              displayedNotes = group.notes.slice(0, afterAnnotations);
              const afterNotes = Math.max(0, afterAnnotations - displayedNotes.length);
              displayedSummaries = group.summaries.slice(0, afterNotes);
            }

            return (
              <div
                key={group.domain}
                className={`flex flex-col md:flex-row gap-8 font-normal ${
                  index > 0 ? "border-t border-blue-400/70 pt-10 mt-10" : ""
                }`}
              >
                {/* Sticky Side Website Info */}
                <aside className="md:w-72 shrink-0">
                  <div className="md:sticky md:top-28 bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-xl p-4 flex flex-col shadow-sm">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 w-full">
                        <h2
                          className="text-lg font-normal text-zinc-950 tracking-tight truncate min-w-0"
                          title={group.domain}
                        >
                          {group.domain}
                        </h2>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-xs text-zinc-500 font-normal whitespace-nowrap">
                            {totalGroupItems} item{totalGroupItems !== 1 ? "s" : ""}
                          </span>
                          <ChevronRight className="w-4 h-4 text-blue-700 shrink-0" />
                        </div>
                      </div>
                      {group.pageTitles.length > 0 && (
                        <p
                          className="text-xs text-zinc-500 font-normal line-clamp-2 break-words"
                          title={group.pageTitles[0]}
                        >
                          {group.pageTitles[0]}
                        </p>
                      )}
                    </div>

                    {/* Icon-only Quick Actions Footer */}
                    <div className="pt-3 mt-3 border-t border-zinc-200/80 flex items-center justify-center gap-3">
                      <button
                        onClick={() => handleDownloadSiteMarkdown(group)}
                        title="Export as Markdown"
                        className="p-2 rounded-lg text-zinc-500 hover:text-blue-700 hover:bg-blue-50/80 border border-transparent hover:border-blue-200 transition-colors"
                      >
                        <Download className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleCopySiteMarkdown(group)}
                        title={
                          copiedDomain === group.domain
                            ? "Copied Markdown!"
                            : "Copy as Markdown"
                        }
                        className="p-2 rounded-lg text-zinc-500 hover:text-blue-700 hover:bg-blue-50/80 border border-transparent hover:border-blue-200 transition-colors"
                      >
                        {copiedDomain === group.domain ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>

                      {group.sampleUrl && (
                        <a
                          href={group.sampleUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Visit Site"
                          className="p-2 rounded-lg text-zinc-500 hover:text-blue-700 hover:bg-blue-50/80 border border-transparent hover:border-blue-200 transition-colors"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </aside>

                {/* Right Column: Website Content */}
                <div className="flex-1 min-w-0 space-y-4">

                {/* Highlights Sub-list */}
                {displayedAnnotations.length > 0 && (
                  <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-xl p-4 space-y-3 shadow-sm">
                    {activeTab === "all" && (
                      <h3 className="text-xs font-medium text-zinc-500 mb-2">
                        Highlights ({group.annotations.length})
                      </h3>
                    )}
                    {displayedAnnotations.map((item) => {
                      const colorStyle =
                        COLOR_STYLES[item.color] || COLOR_STYLES.yellow;
                      return (
                        <div
                          key={item.id}
                          className={`bg-zinc-50/80 border border-zinc-200 rounded-lg p-4 transition-all ${colorStyle.hoverBorder} font-normal`}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-2 flex-1">
                              <p
                                className={`text-sm text-zinc-800 ${colorStyle.bg} border-l-2 ${colorStyle.border} pl-3 py-1.5 font-normal`}
                              >
                                "{item.selectedText}"
                              </p>
                              {item.note && (
                                <p className="text-xs text-zinc-600 font-normal pl-3">
                                  Note: {item.note}
                                </p>
                              )}
                              <div className="flex items-center gap-3 text-[11px] text-zinc-500 pt-1 font-normal flex-wrap">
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
                                className="p-1.5 text-zinc-400 hover:text-blue-600 transition-colors"
                                title="Jump to source page"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                              <button
                                onClick={() => handleDeleteAnnotation(item.id)}
                                className="p-1.5 text-zinc-400 hover:text-red-500 transition-colors"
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
                  <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-xl p-4 space-y-3 shadow-sm">
                    {activeTab === "all" && (
                      <h3 className="text-xs font-medium text-zinc-500 mb-2">
                        Notes ({group.notes.length})
                      </h3>
                    )}
                    {displayedNotes.map((item) => (
                      <div
                        key={item.id}
                        className="bg-zinc-50/80 border border-zinc-200 rounded-lg p-4 transition-all hover:border-blue-400 font-normal"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-1 flex-1">
                            {item.title && (
                              <h4 className="text-sm font-normal text-zinc-950">
                                {item.title}
                              </h4>
                            )}
                            <p className="text-xs text-zinc-700 font-normal">
                              {item.content}
                            </p>
                            <div className="flex items-center gap-3 text-[11px] text-zinc-500 pt-2 font-normal flex-wrap">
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
                                className="p-1.5 text-zinc-400 hover:text-blue-600 transition-colors"
                                title="Jump to source page"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            )}
                            <button
                              onClick={() => handleDeleteNote(item.id)}
                              className="p-1.5 text-zinc-400 hover:text-red-500 transition-colors"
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

                {/* AI Summaries Sub-list */}
                {displayedSummaries.length > 0 && (
                  <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-xl p-4 space-y-3 shadow-sm">
                    {activeTab === "all" && (
                      <h3 className="text-xs font-medium text-zinc-500 mb-2">
                        AI Summaries ({group.summaries.length})
                      </h3>
                    )}
                    {displayedSummaries.map((item) => {
                      const isSummaryExpanded = !!expandedSummaries[item.id];
                      const isLongSummary = item.content.length > 500;
                      return (
                        <div
                          key={item.id}
                          className="bg-zinc-50/80 border border-zinc-200 rounded-lg p-4 transition-all hover:border-blue-400 font-normal"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-2 flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[11px] uppercase tracking-wider text-zinc-500">
                                  {item.mode} summary
                                </span>
                                {item.pageTitle && (
                                  <h4 className="text-sm text-zinc-950 truncate">
                                    · {item.pageTitle}
                                  </h4>
                                )}
                              </div>

                              <div
                                className={
                                  !isSummaryExpanded && isLongSummary
                                    ? "max-h-56 overflow-hidden relative"
                                    : ""
                                }
                              >
                                <MarkdownRenderer content={item.content} />
                                {!isSummaryExpanded && isLongSummary && (
                                  <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-zinc-50 to-transparent pointer-events-none" />
                                )}
                              </div>

                              {isLongSummary && (
                                <button
                                  onClick={() => toggleSummaryExpanded(item.id)}
                                  className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1 pt-0.5"
                                >
                                  {isSummaryExpanded ? (
                                    <>
                                      <span>Show Less</span>
                                      <ChevronUp className="w-3.5 h-3.5" />
                                    </>
                                  ) : (
                                    <>
                                      <span>Read Full Summary</span>
                                      <ChevronDown className="w-3.5 h-3.5" />
                                    </>
                                  )}
                                </button>
                              )}

                              <div className="flex items-center gap-3 text-[11px] text-zinc-500 pt-1 font-normal flex-wrap">
                                {extractRoute(item.url) && (
                                  <>
                                    <span
                                      className="truncate max-w-md"
                                      title={item.url}
                                    >
                                      {extractRoute(item.url)}
                                    </span>
                                    <span>•</span>
                                  </>
                                )}
                                <span>{formatDate(item.createdAt)}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {item.url && (
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1.5 text-zinc-400 hover:text-blue-600 transition-colors"
                                  title="Jump to source page"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                              )}
                              <button
                                onClick={() => handleDeleteSummary(item.id)}
                                className="p-1.5 text-zinc-400 hover:text-red-500 transition-colors"
                                title="Delete summary"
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

                {/* Show More / Show Less Toggle Button */}
                {totalGroupItems > 3 && (
                  <div className="pt-4 border-t border-zinc-200 mt-4 flex justify-center">
                    <button
                      onClick={() => toggleGroupExpanded(group.domain)}
                      className="flex items-center gap-1.5 text-xs text-blue-700 hover:text-blue-800 font-normal py-1.5 px-4 rounded-md bg-white border border-zinc-300 hover:bg-blue-50 hover:border-blue-400 transition-colors shadow-sm"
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
              </div>
            );
          })}

      </main>
    </div>
  );
}

