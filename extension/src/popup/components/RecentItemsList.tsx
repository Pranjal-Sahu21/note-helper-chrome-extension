import React from "react";
import { Annotation } from "../../types/annotation";
import { Note } from "../../types/note";
import { Summary } from "../../types/summary";
import { truncateText } from "../../lib/utils";

interface RecentItemsListProps {
  annotations: Annotation[];
  notes: Note[];
  summaries: Summary[];
  currentTitle: string;
  colorAccents: Record<string, string>;
  stripMarkdown: (md: string) => string;
  onSelectSummary: (summary: Summary) => void;
  onScrollToHighlight: (id: string) => void;
}

export function RecentItemsList({
  annotations,
  notes,
  summaries,
  colorAccents,
  stripMarkdown,
  onSelectSummary,
  onScrollToHighlight,
}: RecentItemsListProps) {
  if (annotations.length === 0 && notes.length === 0 && summaries.length === 0) {
    return (
      <div className="bg-zinc-50 border border-dashed border-zinc-200 rounded-md p-4 text-center">
        <p className="text-xs text-zinc-600 font-normal">No saved items yet</p>
        <p className="text-[11px] text-zinc-500 mt-1 font-normal">
          Highlight text or save notes on any page
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-h-[200px] overflow-y-auto pr-1">
      {summaries.length > 0 && (
        <div className="space-y-1.5">
          <span className="text-[10px] uppercase text-zinc-500 font-medium">
            AI Summaries
          </span>
          {summaries.slice(0, 5).map((item) => (
            <div
              key={item.id}
              onClick={() => onSelectSummary(item)}
              className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-md p-2 text-xs font-normal cursor-pointer hover:bg-white transition-colors shadow-sm"
            >
              <p className="text-zinc-900 font-medium mb-1">
                {item.mode.charAt(0).toUpperCase() + item.mode.slice(1)} Summary
              </p>
              <p className="text-zinc-600 line-clamp-2 font-normal">
                {stripMarkdown(item.content)}
              </p>
            </div>
          ))}
        </div>
      )}

      {notes.length > 0 && (
        <div className="space-y-1.5">
          <span className="text-[10px] uppercase text-zinc-500 font-medium">
            Page Notes
          </span>
          {notes.slice(0, 5).map((item) => (
            <div
              key={item.id}
              className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-md p-2 text-xs font-normal shadow-sm"
            >
              {item.title && (
                <p className="text-zinc-900 font-normal truncate mb-0.5">
                  {item.title}
                </p>
              )}
              <p className="text-zinc-700 line-clamp-2 font-normal">
                {truncateText(item.content, 80)}
              </p>
            </div>
          ))}
        </div>
      )}

      {annotations.length > 0 && (
        <div className="space-y-1.5">
          <span className="text-[10px] uppercase text-zinc-500 font-medium">
            Highlights
          </span>
          {annotations.slice(0, 5).map((item) => (
            <div
              key={item.id}
              onClick={() => onScrollToHighlight(item.id)}
              className={`bg-white/80 backdrop-blur-sm border border-zinc-200/80 ${
                colorAccents[item.color] || colorAccents.yellow
              } rounded-md p-2 text-xs font-normal cursor-pointer hover:bg-white transition-colors shadow-sm`}
            >
              <p className="text-zinc-800 line-clamp-2 font-normal">
                "{truncateText(item.selectedText, 80)}"
              </p>
              {item.note && (
                <p className="text-[11px] text-zinc-500 mt-1 font-normal">
                  Note: {item.note}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
