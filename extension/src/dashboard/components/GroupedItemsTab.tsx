import React from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Maximize2,
  Pause,
  Play,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import { Annotation } from "../../types/annotation";
import { Note } from "../../types/note";
import { Summary } from "../../types/summary";
import { extractRoute, formatDate } from "../../lib/utils";
import { MarkdownRenderer } from "../../components/MarkdownRenderer";
import { SpeedSelector } from "../../components/SpeedSelector";
import {
  AudioPlaybackState,
  COLOR_STYLES,
  TabType,
  WebsiteGroup,
} from "../types";

interface GroupedItemsTabProps {
  activeTab: TabType;
  searchQuery: string;
  websiteGroups: WebsiteGroup[];
  expandedGroups: Record<string, boolean>;
  expandedSummaries: Record<string, boolean>;
  highlightedItemId: string | null;
  downloadingSummaryId: string | null;
  copiedDomain: string | null;
  copiedRoute: string | null;
  playingSummaryId: string | null;
  speechState: AudioPlaybackState;
  speechRate: number;
  onToggleGroupExpanded: (domain: string) => void;
  onToggleSummaryExpanded: (id: string) => void;
  onDownloadSite: (group: WebsiteGroup) => void;
  onCopySite: (group: WebsiteGroup) => void;
  onDownloadRoute: (
    domain: string,
    route: string,
    items: { annotations: Annotation[]; notes: Note[]; summaries: Summary[] },
  ) => void;
  onCopyRoute: (
    domain: string,
    route: string,
    items: { annotations: Annotation[]; notes: Note[]; summaries: Summary[] },
  ) => void;
  onDeleteAnnotation: (id: string) => void;
  onDeleteNote: (id: string) => void;
  onDeleteSummary: (id: string) => void;
  onOpenFullScreenSummary: (summary: Summary) => void;
  onToggleSummarySpeech: (summary: Summary) => void;
  onSelectSpeechRate: (rate: number) => void;
  onStopSpeech: () => void;
}

export function GroupedItemsTab({
  activeTab,
  searchQuery,
  websiteGroups,
  expandedGroups,
  expandedSummaries,
  highlightedItemId,
  downloadingSummaryId,
  copiedDomain,
  copiedRoute,
  playingSummaryId,
  speechState,
  speechRate,
  onToggleGroupExpanded,
  onToggleSummaryExpanded,
  onDownloadSite,
  onCopySite,
  onDownloadRoute,
  onCopyRoute,
  onDeleteAnnotation,
  onDeleteNote,
  onDeleteSummary,
  onOpenFullScreenSummary,
  onToggleSummarySpeech,
  onSelectSpeechRate,
  onStopSpeech,
}: GroupedItemsTabProps) {
  if (websiteGroups.length === 0) {
    return (
      <div className="text-center py-20 border border-dashed border-zinc-300/80 rounded-xl bg-white/75 backdrop-blur-sm">
        <img
          src="/icon.svg"
          alt="PageGist Logo Empty State"
          className="w-16 h-16 opacity-60 mx-auto mb-3 rounded-md object-cover"
        />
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
    );
  }

  return (
    <>
      {websiteGroups.map((group, index) => {
        const totalGroupItems =
          group.annotations.length + group.notes.length + group.summaries.length;
        const isExpanded = !!expandedGroups[group.domain];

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
              <div className="md:sticky md:top-20 bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-xl p-4 flex flex-col shadow-sm">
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
                    <div className="bg-[#f4f7fb] border border-blue-200/70 rounded-lg p-3 mt-3 space-y-1.5">
                      {group.pageTitles.map((title) => (
                        <p
                          key={title}
                          className="text-xs text-zinc-500 font-normal truncate"
                          title={title}
                        >
                          · {title}
                        </p>
                      ))}
                    </div>
                  )}
                </div>

                {/* Icon-only Quick Actions Footer */}
                <div className="pt-3 mt-3 border-t border-zinc-200/80 flex items-center justify-center gap-3">
                  <button
                    onClick={() => onDownloadSite(group)}
                    disabled={downloadingSummaryId !== null}
                    title={
                      downloadingSummaryId === `site:${group.domain}`
                        ? "Preparing .zip export..."
                        : downloadingSummaryId !== null
                          ? "Another export is already in progress"
                          : group.summaries.length > 0
                            ? "Export site (.md + .mp3s as .zip)"
                            : "Export as Markdown"
                    }
                    className="p-2 rounded-lg text-zinc-500 hover:text-blue-700 hover:bg-blue-50/80 border border-transparent hover:border-blue-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {downloadingSummaryId === `site:${group.domain}` ? (
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    onClick={() => onCopySite(group)}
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
                      href={(() => {
                        try {
                          return new URL(group.sampleUrl).origin;
                        } catch {
                          return `https://${group.domain}`;
                        }
                      })()}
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

            {/* Right Column: Website Content grouped by Route */}
            <div className="flex-1 min-w-0 space-y-6">
              {(() => {
                const routeMap: Record<
                  string,
                  {
                    route: string;
                    annotations: Annotation[];
                    notes: Note[];
                    summaries: Summary[];
                    latestTimestamp: number;
                  }
                > = {};

                const getRouteKey = (url?: string) => {
                  if (!url) return "General";
                  const r = extractRoute(url);
                  return r || "/";
                };

                const ensureRoute = (route: string) => {
                  if (!routeMap[route]) {
                    routeMap[route] = {
                      route,
                      annotations: [],
                      notes: [],
                      summaries: [],
                      latestTimestamp: 0,
                    };
                  }
                  return routeMap[route];
                };

                displayedAnnotations.forEach((item) => {
                  const rg = ensureRoute(getRouteKey(item.url));
                  rg.annotations.push(item);
                  if (item.createdAt > rg.latestTimestamp) {
                    rg.latestTimestamp = item.createdAt;
                  }
                });

                displayedNotes.forEach((item) => {
                  const rg = ensureRoute(getRouteKey(item.url));
                  rg.notes.push(item);
                  if (item.createdAt > rg.latestTimestamp) {
                    rg.latestTimestamp = item.createdAt;
                  }
                });

                displayedSummaries.forEach((item) => {
                  const rg = ensureRoute(getRouteKey(item.url));
                  rg.summaries.push(item);
                  if (item.createdAt > rg.latestTimestamp) {
                    rg.latestTimestamp = item.createdAt;
                  }
                });

                const routeGroups = Object.values(routeMap).sort(
                  (a, b) => b.latestTimestamp - a.latestTimestamp,
                );

                return routeGroups.map((rg) => {
                  const routeAllItems = {
                    annotations: group.annotations.filter(
                      (i) => getRouteKey(i.url) === rg.route,
                    ),
                    notes: group.notes.filter((i) => getRouteKey(i.url) === rg.route),
                    summaries: group.summaries.filter(
                      (i) => getRouteKey(i.url) === rg.route,
                    ),
                  };
                  const totalRouteCount =
                    routeAllItems.annotations.length +
                    routeAllItems.notes.length +
                    routeAllItems.summaries.length;

                  const sampleItemUrl =
                    rg.annotations[0]?.url ||
                    rg.notes[0]?.url ||
                    rg.summaries[0]?.url ||
                    group.sampleUrl;
                  const cleanRouteUrl = sampleItemUrl
                    ? sampleItemUrl.split("#")[0]
                    : `https://${group.domain}${rg.route}`;

                  return (
                    <div
                      key={rg.route}
                      className="bg-white/60 backdrop-blur-sm border border-blue-200/70 rounded-xl p-4 space-y-4 shadow-sm"
                    >
                      {/* Route Header (hidden for root "/" or "General") */}
                      {rg.route !== "/" && rg.route !== "General" && (
                        <div className="flex items-center justify-between gap-3 pb-3 border-b border-blue-200/80">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <a
                              href={cleanRouteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-medium text-blue-700 hover:text-blue-800 hover:underline flex items-center gap-1.5 min-w-0"
                              title={`Open ${cleanRouteUrl}`}
                            >
                              <span className="truncate">{rg.route}</span>
                              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                            </a>
                            <span className="text-xs text-zinc-500 shrink-0 whitespace-nowrap">
                              · {totalRouteCount} item{totalRouteCount !== 1 ? "s" : ""}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() =>
                                onDownloadRoute(group.domain, rg.route, routeAllItems)
                              }
                              disabled={downloadingSummaryId !== null}
                              title={
                                downloadingSummaryId === `route:${group.domain}${rg.route}`
                                  ? "Preparing .zip export..."
                                  : downloadingSummaryId !== null
                                    ? "Another export is already in progress"
                                    : "Export route"
                              }
                              className="p-1.5 rounded-md text-zinc-500 hover:text-blue-700 hover:bg-blue-100/70 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                              {downloadingSummaryId === `route:${group.domain}${rg.route}` ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                              ) : (
                                <Download className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              onClick={() =>
                                onCopyRoute(group.domain, rg.route, routeAllItems)
                              }
                              title={
                                copiedRoute === `${group.domain}${rg.route}`
                                  ? "Copied Markdown!"
                                  : "Copy route as Markdown"
                              }
                              className="p-1.5 rounded-md text-zinc-500 hover:text-blue-700 hover:bg-blue-100/70 transition-colors"
                            >
                              {copiedRoute === `${group.domain}${rg.route}` ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Highlights Sub-list */}
                      {rg.annotations.length > 0 && (
                        <div className="space-y-3">
                          {activeTab === "all" && (
                            <h3 className="text-xs font-medium text-zinc-500 mb-2">
                              Highlights ({rg.annotations.length})
                            </h3>
                          )}
                          {rg.annotations.map((item) => {
                            const colorStyle =
                              COLOR_STYLES[item.color] || COLOR_STYLES.yellow;
                            return (
                              <div
                                key={item.id}
                                id={`item-${item.id}`}
                                className={`bg-zinc-50/80 border border-zinc-200 rounded-lg p-4 transition-all ${colorStyle.hoverBorder} ${
                                  highlightedItemId === item.id
                                    ? "ring-2 ring-blue-500 bg-blue-50/40"
                                    : ""
                                } font-normal`}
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
                                          <span
                                            className="truncate max-w-md"
                                            title={item.url}
                                          >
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
                                      onClick={() => onDeleteAnnotation(item.id)}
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
                      {rg.notes.length > 0 && (
                        <div className="space-y-3">
                          {activeTab === "all" && (
                            <h3 className="text-xs font-medium text-zinc-500 mb-2">
                              Notes ({rg.notes.length})
                            </h3>
                          )}
                          {rg.notes.map((item) => (
                            <div
                              key={item.id}
                              id={`item-${item.id}`}
                              className={`bg-zinc-50/80 border border-zinc-200 rounded-lg p-4 transition-all hover:border-blue-400 ${
                                highlightedItemId === item.id
                                  ? "ring-2 ring-blue-500 bg-blue-50/40"
                                  : ""
                              } font-normal`}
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
                                    onClick={() => onDeleteNote(item.id)}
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
                      {rg.summaries.length > 0 && (
                        <div className="space-y-3">
                          {activeTab === "all" && (
                            <h3 className="text-xs font-medium text-zinc-500 mb-2">
                              AI Summaries ({rg.summaries.length})
                            </h3>
                          )}
                          {rg.summaries.map((item) => {
                            const isSummaryExpanded = !!expandedSummaries[item.id];
                            const isLongSummary = item.content.length > 500;
                            const isVeryLongSummary =
                              item.content.length > 1000 ||
                              item.content.split("\n").length > 14;
                            const isPlayingThis =
                              playingSummaryId === item.id && speechState !== "idle";
                            return (
                              <div
                                key={item.id}
                                id={`item-${item.id}`}
                                className={`bg-zinc-50/80 border border-zinc-200 rounded-lg p-4 transition-all hover:border-blue-400 ${
                                  highlightedItemId === item.id
                                    ? "ring-2 ring-blue-500 bg-blue-50/40"
                                    : ""
                                } font-normal`}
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

                                    {(isLongSummary || isVeryLongSummary) && (
                                      <div className="flex items-center gap-4 pt-0.5 flex-wrap">
                                        {isLongSummary && (
                                          <button
                                            onClick={() => onToggleSummaryExpanded(item.id)}
                                            className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1"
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

                                        {isVeryLongSummary && (
                                          <button
                                            onClick={() => onOpenFullScreenSummary(item)}
                                            className="text-xs text-zinc-600 hover:text-zinc-950 flex items-center gap-1 transition-colors"
                                            title="View summary in full screen"
                                          >
                                            <Maximize2 className="w-3.5 h-3.5" />
                                            <span>Full Screen</span>
                                          </button>
                                        )}
                                      </div>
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
                                    <button
                                      onClick={() => onToggleSummarySpeech(item)}
                                      className={`p-1.5 transition-colors rounded ${
                                        isPlayingThis
                                          ? "text-blue-600 bg-blue-50"
                                          : "text-zinc-400 hover:text-blue-600"
                                      }`}
                                      title={
                                        isPlayingThis && speechState === "playing"
                                          ? "Pause audio"
                                          : isPlayingThis && speechState === "paused"
                                            ? "Resume audio"
                                            : "Listen to summary"
                                      }
                                    >
                                      {isPlayingThis && speechState === "playing" ? (
                                        <Pause className="w-4 h-4" />
                                      ) : isPlayingThis && speechState === "paused" ? (
                                        <Play className="w-4 h-4" />
                                      ) : (
                                        <Volume2 className="w-4 h-4" />
                                      )}
                                    </button>
                                    {isPlayingThis && (
                                      <>
                                        <SpeedSelector
                                          value={speechRate}
                                          onChange={onSelectSpeechRate}
                                          direction="down"
                                          size="xs"
                                        />
                                        <button
                                          onClick={onStopSpeech}
                                          className="p-1.5 text-zinc-400 hover:text-red-500 transition-colors"
                                          title="Stop audio"
                                        >
                                          <Square className="w-3.5 h-3.5 fill-current" />
                                        </button>
                                      </>
                                    )}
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
                                      onClick={() => onDeleteSummary(item.id)}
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
                    </div>
                  );
                });
              })()}

              {/* Show More / Show Less Toggle Button */}
              {totalGroupItems > 3 && (
                <div className="pt-4 border-t border-zinc-200 mt-4 flex justify-center">
                  <button
                    onClick={() => onToggleGroupExpanded(group.domain)}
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
    </>
  );
}
