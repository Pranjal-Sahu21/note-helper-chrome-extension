import React from "react";
import { Loader2, Pause, Play, SkipBack, SkipForward, Square, Volume2 } from "lucide-react";
import { Summary } from "../../types/summary";
import { extractDomain } from "../../lib/utils";
import { SpeedSelector } from "../../components/SpeedSelector";
import { AudioPlaybackState } from "../types";
import { formatAudioTime } from "../utils/export";

interface AudioPlayerBarProps {
  summary: Summary | null;
  isVisible: boolean;
  playbackState: AudioPlaybackState;
  rate: number;
  progress: { current: number; duration: number };
  onTogglePlayPause: (summary: Summary) => void;
  onSeek: (seconds: number) => void;
  onSelectRate: (rate: number) => void;
  onStop: () => void;
}

export function AudioPlayerBar({
  summary,
  isVisible,
  playbackState,
  rate,
  progress,
  onTogglePlayPause,
  onSeek,
  onSelectRate,
  onStop,
}: AudioPlayerBarProps) {
  if (!summary) return null;

  return (
    <div
      className={`fixed bottom-5 left-1/2 z-[120] w-[min(94vw,600px)] bg-white/95 backdrop-blur-md border border-zinc-200 shadow-lg rounded-2xl px-4 py-3 flex items-center gap-3 will-change-transform transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isVisible
          ? "-translate-x-1/2 translate-y-0 opacity-100 pointer-events-auto"
          : "-translate-x-1/2 translate-y-[calc(100%+24px)] opacity-0 pointer-events-none"
      }`}
    >
      <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
        {playbackState === "loading" ? (
          <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
        ) : (
          <Volume2 className="w-4 h-4 text-blue-600" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2 mb-1">
          <p className="text-xs font-medium text-zinc-900 truncate">
            {summary.pageTitle || extractDomain(summary.url) || "Audio Summary"}
          </p>
          <span className="text-[10px] text-zinc-500 shrink-0 tabular-nums">
            {playbackState === "loading"
              ? "Generating audio..."
              : `${formatAudioTime(progress.current)} / ${formatAudioTime(progress.duration)}`}
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={progress.duration > 0 ? progress.duration : 1}
          step={0.1}
          value={Math.min(progress.current, progress.duration || 1)}
          disabled={progress.duration <= 0 || playbackState === "loading"}
          onChange={(e) => onSeek(parseFloat(e.target.value))}
          className="w-full h-1.5 accent-blue-600 cursor-pointer disabled:opacity-40"
          aria-label="Audio playback progress"
        />
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          onClick={() => onSeek(progress.current - 10)}
          disabled={progress.duration <= 0 || playbackState === "loading"}
          className="p-1.5 rounded-lg text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 disabled:opacity-30 transition-colors"
          title="Back 10 seconds"
        >
          <SkipBack className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={() => onTogglePlayPause(summary)}
          disabled={playbackState === "loading"}
          className="p-2 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white transition-colors shadow-sm"
          title={playbackState === "playing" ? "Pause" : "Resume"}
        >
          {playbackState === "loading" ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : playbackState === "playing" ? (
            <Pause className="w-3.5 h-3.5" />
          ) : (
            <Play className="w-3.5 h-3.5 ml-0.5" />
          )}
        </button>

        <button
          onClick={() => onSeek(progress.current + 10)}
          disabled={progress.duration <= 0 || playbackState === "loading"}
          className="p-1.5 rounded-lg text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 disabled:opacity-30 transition-colors"
          title="Forward 10 seconds"
        >
          <SkipForward className="w-3.5 h-3.5" />
        </button>

        <SpeedSelector
          value={rate}
          onChange={onSelectRate}
          direction="up"
          size="sm"
          className="ml-0.5"
        />

        <button
          onClick={onStop}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors"
          title="Stop & close player"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
        </button>
      </div>
    </div>
  );
}
