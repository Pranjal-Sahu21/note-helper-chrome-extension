import React, { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

export const AUDIO_SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2] as const;

interface SpeedSelectorProps {
  value: number;
  onChange: (rate: number) => void;
  direction?: "up" | "down";
  size?: "xs" | "sm";
  className?: string;
}

export function SpeedSelector({
  value,
  onChange,
  direction = "up",
  size = "sm",
  className = "",
}: SpeedSelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [open]);

  const buttonClasses =
    size === "xs"
      ? "px-1.5 py-0.5 text-[10px] rounded bg-white border border-blue-200 text-blue-700 hover:bg-blue-50"
      : "px-2 py-1 text-[11px] rounded-lg bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-zinc-700";

  const menuPosition =
    direction === "up"
      ? "bottom-full mb-2 origin-bottom"
      : "top-full mt-2 origin-top";

  const closedTransform =
    direction === "up"
      ? "translate-y-2 scale-95 opacity-0 pointer-events-none"
      : "-translate-y-2 scale-95 opacity-0 pointer-events-none";

  return (
    <div ref={containerRef} className={`relative inline-flex ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`font-medium transition-colors tabular-nums ${buttonClasses} ${
          open ? "border-blue-400 bg-blue-50 text-blue-700" : ""
        }`}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Select playback speed"
      >
        {value}x
      </button>

      <div
        role="menu"
        aria-label="Playback speed options"
        className={`absolute right-0 z-[140] w-24 bg-white/95 backdrop-blur-md border border-zinc-200 rounded-xl shadow-lg p-1 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${menuPosition} ${
          open
            ? "translate-y-0 scale-100 opacity-100 pointer-events-auto"
            : closedTransform
        }`}
      >
        {AUDIO_SPEED_OPTIONS.map((rate) => {
          const isActive = rate === value;
          return (
            <button
              key={rate}
              type="button"
              role="menuitemradio"
              aria-checked={isActive}
              onClick={() => {
                onChange(rate);
                setOpen(false);
              }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] transition-colors tabular-nums ${
                isActive
                  ? "bg-blue-50 text-blue-700 font-medium"
                  : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950"
              }`}
            >
              <span>{rate}x</span>
              {isActive && <Check className="w-3 h-3 text-blue-600" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
