import React from "react";
import { Loader2, Square, Volume2, X } from "lucide-react";
import { SpeedSelector } from "../../components/SpeedSelector";

export type PopupAudioState = "idle" | "loading" | "playing" | "paused";

interface PopupAudioBarProps {
  speechState: PopupAudioState;
  speechError: string | null;
  speechRate: number;
  onSelectRate: (rate: number) => void;
  onStop: () => void;
  onDismissError: () => void;
}

export function PopupAudioBar({
  speechState,
  speechError,
  speechRate,
  onSelectRate,
  onStop,
  onDismissError,
}: PopupAudioBarProps) {
  if (speechState === "idle" && !speechError) return null;

  return (
    <div
      className={`rounded-md px-3 py-2 mb-4 flex items-start justify-between gap-2 min-w-0 max-w-full overflow-hidden border ${
        speechError
          ? "bg-red-50/80 border-red-200/80"
          : "bg-blue-50/70 border-blue-200/80"
      }`}
    >
      {speechError ? (
        <span className="text-[11px] text-red-700 min-w-0 flex-1 break-words [overflow-wrap:anywhere] leading-snug">
          {speechError}
        </span>
      ) : (
        <div className="flex items-center gap-2 min-w-0">
          {speechState === "loading" ? (
            <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin shrink-0" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          )}
          <span className="text-[11px] text-blue-900 font-medium truncate">
            {speechState === "loading"
              ? "Generating audio..."
              : speechState === "playing"
                ? "Playing audio..."
                : "Paused"}
          </span>
        </div>
      )}
      <div className="flex items-center gap-1.5 shrink-0">
        {speechState !== "idle" && (
          <>
            <SpeedSelector
              value={speechRate}
              onChange={onSelectRate}
              direction="down"
              size="xs"
            />
            <button
              onClick={onStop}
              className="p-1 text-zinc-500 hover:text-red-600 rounded hover:bg-white"
              title="Stop audio"
            >
              <Square className="w-3 h-3 fill-current" />
            </button>
          </>
        )}
        {speechError && (
          <button
            onClick={onDismissError}
            className="p-0.5 text-zinc-400 hover:text-zinc-700"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
