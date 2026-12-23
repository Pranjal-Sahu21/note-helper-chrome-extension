import React from "react";
import { X } from "lucide-react";
import { htmlToMarkdown } from "../../lib/utils";
import { MarkdownRenderer } from "../../components/MarkdownRenderer";

export interface ExtractionResultData {
  isSummary?: boolean;
  mode?: string;
  title?: string;
  byline?: string;
  content?: string;
  textContent?: string;
}

interface ReaderSummaryViewProps {
  result: ExtractionResultData;
  onClose: () => void;
}

export function ReaderSummaryView({ result, onClose }: ReaderSummaryViewProps) {
  return (
    <div className="flex flex-col w-[360px] min-h-[420px] max-h-[520px] bg-[#f4f7fb] text-zinc-800 font-normal border border-zinc-200 rounded-none shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-blue-200/80 shrink-0">
        <div className="flex items-center gap-2 min-w-0 pr-2">
          {result.isSummary ? (
            <h1 className="text-sm font-medium text-zinc-950 truncate">
              AI Summary
              {result.mode && (
                <span className="text-xs text-blue-700 font-normal ml-1.5 capitalize">
                  · {result.mode}
                </span>
              )}
            </h1>
          ) : (
            <h1 className="text-sm font-medium text-zinc-950 truncate">
              Reader Mode
            </h1>
          )}
        </div>
        <button
          onClick={onClose}
          className="text-zinc-500 hover:text-zinc-900 p-1 rounded-md hover:bg-zinc-100 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto overflow-x-hidden min-w-0 p-3.5 space-y-3">
        {!result.isSummary && (result.title || result.byline) && (
          <div className="bg-white border border-zinc-200/80 rounded-lg p-3 shadow-sm space-y-1 min-w-0 break-words [overflow-wrap:anywhere]">
            {result.title && (
              <h2 className="text-sm font-medium text-zinc-950 leading-snug break-words">
                {result.title}
              </h2>
            )}
            {result.byline && (
              <p className="text-[11px] text-zinc-500 break-words">
                By {result.byline}
              </p>
            )}
          </div>
        )}
        <div className="bg-white border border-zinc-200/80 rounded-lg p-3.5 shadow-sm min-w-0 break-words [overflow-wrap:anywhere]">
          <MarkdownRenderer
            content={
              result.isSummary
                ? result.textContent || ""
                : result.content
                  ? htmlToMarkdown(result.content)
                  : result.textContent || ""
            }
          />
        </div>
      </div>
    </div>
  );
}
