import React from "react";
import { Check, Loader2 } from "lucide-react";
import { ExportProgressState } from "../types";

interface ExportProgressToastProps {
  progress: ExportProgressState | null;
}

export function ExportProgressToast({ progress }: ExportProgressToastProps) {
  if (!progress) return null;

  const pct =
    progress.total > 0
      ? Math.max(
          12,
          Math.min(100, Math.round((progress.completed / progress.total) * 100)),
        )
      : 100;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-20 right-5 z-[130] w-[min(92vw,320px)] bg-white/95 backdrop-blur-md border border-zinc-200 shadow-lg rounded-xl p-3.5 space-y-2 transition-all duration-300"
    >
      <div className="flex items-start gap-2.5">
        {progress.status === "done" ? (
          <div className="w-6 h-6 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0 mt-0.5">
            <Check className="w-3.5 h-3.5 text-emerald-600" />
          </div>
        ) : (
          <div className="w-6 h-6 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0 mt-0.5">
            <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-zinc-900 truncate">
            {progress.status === "done"
              ? `Exported ${progress.label}`
              : `Bundling ${progress.label}`}
          </p>
          <p className="text-[11px] text-zinc-500 mt-0.5">{progress.step}</p>
        </div>
      </div>
      <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ease-out ${
            progress.status === "done" ? "bg-emerald-500" : "bg-blue-600"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
