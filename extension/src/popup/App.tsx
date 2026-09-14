import React, { useEffect, useState } from "react";
import {
  Sparkles,
  Volume2,
  FileText,
  Settings,
  ExternalLink,
  Brain,
} from "lucide-react";
import { annotationStore } from "../storage/annotation-store";
import { Annotation } from "../types/annotation";
import { extractDomain, truncateText } from "../lib/utils";

const COLOR_ACCENTS: Record<string, string> = {
  yellow: "border-l-2 border-l-yellow-500",
  green: "border-l-2 border-l-green-500",
  blue: "border-l-2 border-l-blue-500",
  pink: "border-l-2 border-l-pink-500",
  orange: "border-l-2 border-l-orange-500",
};

export default function App() {
  const [currentUrl, setCurrentUrl] = useState<string>("Loading...");
  const [currentTitle, setCurrentTitle] = useState<string>("");
  const [annotations, setAnnotations] = useState<Annotation[]>([]);

  useEffect(() => {
    if (typeof chrome !== "undefined" && chrome.tabs?.query) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const activeTab = tabs[0];
        if (activeTab?.url) {
          setCurrentUrl(activeTab.url);
          setCurrentTitle(activeTab.title || "");
          annotationStore.getByUrl(activeTab.url).then(setAnnotations);
        } else {
          setCurrentUrl("https://example.com");
          setCurrentTitle("Example Webpage");
        }
      });
    } else {
      setCurrentUrl("https://example.com");
      setCurrentTitle("Example Webpage");
      annotationStore.getAll().then(setAnnotations);
    }
  }, []);

  const openDashboard = () => {
    if (typeof chrome !== "undefined" && chrome.tabs?.create) {
      chrome.tabs.create({
        url: chrome.runtime.getURL("src/dashboard/index.html"),
      });
    } else {
      window.open("/src/dashboard/index.html", "_blank");
    }
  };

  const openOptions = () => {
    if (typeof chrome !== "undefined" && chrome.runtime?.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.open("/src/options/index.html", "_blank");
    }
  };

  return (
    <div className="flex flex-col w-[360px] h-full bg-[#09090b] text-zinc-200 p-4 font-normal border border-zinc-800 rounded-none shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80 mb-4">
        <div className="flex items-center gap-2">
          <Brain className="w-6 h-6 text-blue-500" />
          <h1 className="text-lg font-normal text-white tracking-tight">
            WebMind
          </h1>
        </div>
        <button
          onClick={openOptions}
          className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800/60 rounded-md transition-colors"
          title="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* Current Page */}
      <div className="mb-4">
        <span className="text-[11px] font-normal uppercase tracking-wider text-zinc-400 block mb-1">
          Current Page
        </span>
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-md p-2.5">
          <p className="text-xs font-normal text-white truncate">
            {currentTitle || "Active Tab"}
          </p>
          <p className="text-[11px] text-zinc-400 truncate mt-0.5 font-normal">
            {extractDomain(currentUrl)}
          </p>
        </div>
      </div>

      {/* Main Action Buttons */}
      <div className="space-y-2 mb-5">
        <button
          disabled
          className="w-full flex items-center justify-center gap-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 rounded-md py-2 px-3 text-xs font-normal transition-all opacity-80 cursor-not-allowed"
          title="Summarization coming in Phase 8"
        >
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          <span>Summarize Page</span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            disabled
            className="flex items-center justify-center gap-1.5 bg-zinc-900 border border-zinc-800 text-zinc-300 rounded-md py-2 px-2.5 text-xs font-normal transition-all opacity-80 cursor-not-allowed"
            title="Audio coming in Phase 9"
          >
            <Volume2 className="w-3.5 h-3.5 text-blue-400" />
            <span>Listen</span>
          </button>
          <button
            disabled
            className="flex items-center justify-center gap-1.5 bg-zinc-900 border border-zinc-800 text-zinc-300 rounded-md py-2 px-2.5 text-xs font-normal transition-all opacity-80 cursor-not-allowed"
            title="Notes coming in Phase 5"
          >
            <FileText className="w-3.5 h-3.5 text-blue-400" />
            <span>Note</span>
          </button>
        </div>
      </div>

      {/* Recent Annotations */}
      <div className="flex-1 min-h-[120px] mb-4">
        <span className="text-[11px] font-normal uppercase tracking-wider text-zinc-400 block mb-2">
          Recent Annotations
        </span>

        {annotations.length === 0 ? (
          <div className="bg-zinc-900/40 border border-dashed border-zinc-800/80 rounded-md p-4 text-center">
            <p className="text-xs text-zinc-400 font-normal">
              No annotations saved yet
            </p>
            <p className="text-[11px] text-zinc-400 mt-1 font-normal">
              Select text on any webpage to highlight
            </p>
          </div>
        ) : (
          <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
            {annotations.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className={`bg-zinc-900/90 border border-zinc-800/80 ${COLOR_ACCENTS[item.color] || COLOR_ACCENTS.yellow} rounded-md p-2 text-xs font-normal`}
              >
                <p className="text-zinc-200 line-clamp-2 font-normal">
                  {truncateText(item.selectedText, 80)}
                </p>
                {item.note && (
                  <p className="text-[11px] text-blue-300 mt-1 font-normal">
                    📝 {item.note}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-end">
        <button
          onClick={openDashboard}
          className="flex items-center gap-1 text-xs font-normal text-blue-400 hover:text-blue-300 transition-colors"
        >
          <span>Open Dashboard</span>
          <ExternalLink className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
