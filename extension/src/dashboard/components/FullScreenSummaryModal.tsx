import React, { MutableRefObject } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Minimize2,
  Pause,
  Play,
  Square,
  Volume2,
} from "lucide-react";
import { Summary } from "../../types/summary";
import { extractDomain, formatDate } from "../../lib/utils";
import { MarkdownRenderer } from "../../components/MarkdownRenderer";
import { SpeedSelector } from "../../components/SpeedSelector";
import { AudioPlaybackState } from "../types";

interface FullScreenSummaryModalProps {
  summary: Summary | null;
  isVisible: boolean;
  originRect: { top: number; left: number; width: number; height: number } | null;
  isHeaderVisible: boolean;
  onHeaderVisibilityChange: (visible: boolean) => void;
  lastScrollTopRef: MutableRefObject<number>;
  playingSummaryId: string | null;
  speechState: AudioPlaybackState;
  speechRate: number;
  copied: boolean;
  isDownloading: boolean;
  onToggleSpeech: (summary: Summary) => void;
  onSelectRate: (rate: number) => void;
  onStopSpeech: () => void;
  onCopy: (summary: Summary) => void;
  onDownload: (summary: Summary) => void;
  onClose: () => void;
}

export function FullScreenSummaryModal({
  summary,
  isVisible,
  originRect,
  isHeaderVisible,
  onHeaderVisibilityChange,
  lastScrollTopRef,
  playingSummaryId,
  speechState,
  speechRate,
  copied,
  isDownloading,
  onToggleSpeech,
  onSelectRate,
  onStopSpeech,
  onCopy,
  onDownload,
  onClose,
}: FullScreenSummaryModalProps) {
  if (!summary) return null;

  const isAudioActive = playingSummaryId === summary.id && speechState !== "idle";

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-zinc-950/20 backdrop-blur-sm transition-opacity duration-300 ease-out ${
          isVisible ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      />
      <div
        style={{
          top: isVisible || !originRect ? "0px" : `${originRect.top}px`,
          left: isVisible || !originRect ? "0px" : `${originRect.left}px`,
          width: isVisible || !originRect ? "100%" : `${originRect.width}px`,
          height: isVisible || !originRect ? "100%" : `${originRect.height}px`,
          borderRadius: isVisible ? "0px" : "0.5rem",
          opacity: isVisible ? 1 : 0,
          transition: isVisible
            ? "top 320ms cubic-bezier(0.22, 1, 0.36, 1), left 320ms cubic-bezier(0.22, 1, 0.36, 1), width 320ms cubic-bezier(0.22, 1, 0.36, 1), height 320ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out"
            : "top 300ms cubic-bezier(0.22, 1, 0.36, 1), left 300ms cubic-bezier(0.22, 1, 0.36, 1), width 300ms cubic-bezier(0.22, 1, 0.36, 1), height 300ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 300ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-in 100ms",
        }}
        className={`fixed z-50 bg-[#f4f7fb] overflow-hidden shadow-2xl border border-zinc-200/80 ${
          isVisible ? "" : "pointer-events-none"
        }`}
      >
        <header
          className={`absolute top-0 inset-x-0 z-10 bg-white/90 backdrop-blur-md border-b border-zinc-200 px-6 py-3.5 transition-all duration-300 ease-out ${
            !isVisible
              ? "opacity-0 -translate-y-full"
              : isHeaderVisible
                ? "opacity-100 translate-y-0 delay-75"
                : "opacity-0 -translate-y-full pointer-events-none"
          }`}
        >
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-4 flex-wrap">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="shrink-0 text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/70">
                  {summary.mode}
                </span>
                <h2 className="text-sm font-medium text-zinc-950 truncate">
                  {summary.pageTitle || extractDomain(summary.url)}
                </h2>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                <span className="truncate" title={summary.url}>
                  {extractDomain(summary.url)}
                </span>
                <span>•</span>
                <span className="shrink-0">{formatDate(summary.createdAt)}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => onToggleSpeech(summary)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                  isAudioActive
                    ? "bg-blue-50 text-blue-700 border-blue-200"
                    : "text-zinc-700 hover:text-zinc-950 bg-white hover:bg-zinc-50 border-zinc-200"
                }`}
                title={
                  isAudioActive && speechState === "playing"
                    ? "Pause audio"
                    : isAudioActive && speechState === "paused"
                      ? "Resume audio"
                      : "Listen to summary"
                }
              >
                {isAudioActive && speechState === "playing" ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                ) : isAudioActive && speechState === "paused" ? (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Listen</span>
                  </>
                )}
              </button>

              {isAudioActive && (
                <>
                  <SpeedSelector
                    value={speechRate}
                    onChange={onSelectRate}
                    direction="down"
                    size="sm"
                  />
                  <button
                    onClick={onStopSpeech}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-zinc-600 hover:text-red-600 bg-white hover:bg-zinc-50 border border-zinc-200"
                    title="Stop audio"
                  >
                    <Square className="w-3 h-3 fill-current" />
                  </button>
                </>
              )}

              <button
                onClick={() => onCopy(summary)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-zinc-700 hover:text-zinc-950 bg-white hover:bg-zinc-50 border border-zinc-200 transition-colors"
                title="Copy summary as Markdown"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              <button
                onClick={() => onDownload(summary)}
                disabled={isDownloading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-zinc-700 hover:text-zinc-950 bg-white hover:bg-zinc-50 border border-zinc-200 disabled:opacity-60 transition-colors"
                title="Download summary (.md) and audio (.mp3) as .zip"
              >
                {isDownloading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                    <span>Bundling...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </>
                )}
              </button>

              {summary.url && (
                <a
                  href={summary.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-zinc-700 hover:text-blue-600 bg-white hover:bg-zinc-50 border border-zinc-200 transition-colors"
                  title="Open source page"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Visit</span>
                </a>
              )}

              <button
                onClick={onClose}
                disabled={isAudioActive}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-white bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title={
                  isAudioActive
                    ? "Stop audio playback to exit full screen"
                    : "Exit full screen (Esc)"
                }
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Exit Full Screen</span>
              </button>
            </div>
          </div>
        </header>

        <div
          onScroll={(e) => {
            const currentScrollTop = e.currentTarget.scrollTop;
            const delta = currentScrollTop - lastScrollTopRef.current;

            if (currentScrollTop <= 16) {
              onHeaderVisibilityChange(true);
            } else if (delta > 8) {
              onHeaderVisibilityChange(false);
            } else if (delta < -8) {
              onHeaderVisibilityChange(true);
            }
            lastScrollTopRef.current = currentScrollTop;
          }}
          className={`h-full overflow-y-auto px-6 pt-24 pb-28 transition-opacity duration-150 ${
            isVisible ? "opacity-100 delay-75" : "opacity-0"
          }`}
        >
          <article className="max-w-3xl mx-auto bg-white border border-zinc-200 rounded-2xl p-8 shadow-sm">
            <MarkdownRenderer content={summary.content} />
          </article>
        </div>
      </div>
    </>
  );
}
