import React, { useEffect, useState } from "react";
import {
  Sparkles,
  Volume2,
  FileText,
  Settings,
  ExternalLink,
  Brain,
  X,
  BookOpen,
  Loader2,
} from "lucide-react";
import { annotationStore } from "../storage/annotation-store";
import { noteStore } from "../storage/note-store";
import { summaryStore } from "../storage/summary-store";
import { Summary, SummaryMode } from "../types/summary";
import { Annotation } from "../types/annotation";
import { Note } from "../types/note";
import { extractDomain, truncateText } from "../lib/utils";
import { MarkdownRenderer } from "../components/MarkdownRenderer";

function stripMarkdown(md: string): string {
  return md
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^[-*_]{3,}\s*$/gm, "")
    .replace(/```[\s\S]*?```/g, "[code]")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^[\s>*+-]+/gm, "")
    .replace(/\n{2,}/g, " ")
    .trim();
}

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
  const [notes, setNotes] = useState<Note[]>([]);
  const [summaries, setSummaries] = useState<Summary[]>([]);
  const [isSummarizing, setIsSummarizing] = useState<boolean>(false);
  const [showSummaryPanel, setShowSummaryPanel] = useState<boolean>(false);
  const [selectedSummaryMode, setSelectedSummaryMode] = useState<SummaryMode>("quick");

  // Note composer state
  const [isCreatingNote, setIsCreatingNote] = useState<boolean>(false);
  const [noteTitle, setNoteTitle] = useState<string>("");
  const [noteContent, setNoteContent] = useState<string>("");

  // Extraction state
  const [extractionResult, setExtractionResult] = useState<any>(null);
  const [isExtracting, setIsExtracting] = useState<boolean>(false);

  const getCleanUrl = (url: string) => {
    let clean = url.replace(/([#&?])wm_hl=([^&]+)(&?)/, (match, p1, id, p3) => {
      if (p3 === '&') return p1;
      return '';
    });
    if (clean.endsWith('?')) clean = clean.slice(0, -1);
    if (clean.endsWith('#')) clean = clean.slice(0, -1);
    return clean;
  };

  const loadData = async (targetUrl?: string) => {
    if (targetUrl && targetUrl !== "https://example.com") {
      const cleanTarget = getCleanUrl(targetUrl);
      const annList = await annotationStore.getByUrl(cleanTarget);
      const noteList = await noteStore.getByUrl(cleanTarget);
      const sumList = await summaryStore.getByUrl(cleanTarget);
      setAnnotations(annList.sort((a, b) => b.createdAt - a.createdAt));
      setNotes(noteList.sort((a, b) => b.createdAt - a.createdAt));
      setSummaries(sumList.sort((a, b) => b.createdAt - a.createdAt));
    } else {
      const annList = await annotationStore.getAll();
      const noteList = await noteStore.getAll();
      const sumList = await summaryStore.getAll();
      setAnnotations(annList.sort((a, b) => b.createdAt - a.createdAt));
      setNotes(noteList.sort((a, b) => b.createdAt - a.createdAt));
      setSummaries(sumList.sort((a, b) => b.createdAt - a.createdAt));
    }
  };

  useEffect(() => {
    if (typeof chrome !== "undefined" && chrome.tabs?.query) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const activeTab = tabs[0];
        if (activeTab?.url) {
          const cleanUrl = getCleanUrl(activeTab.url);
          setCurrentUrl(cleanUrl);
          setCurrentTitle(activeTab.title || "");
          loadData(cleanUrl);
        } else {
          setCurrentUrl("https://example.com");
          setCurrentTitle("Example Webpage");
          loadData();
        }
      });
    } else {
      setCurrentUrl("https://example.com");
      setCurrentTitle("Example Webpage");
      loadData();
    }
  }, []);

  const handleSaveNote = async () => {
    if (!noteContent.trim()) return;
    await noteStore.create({
      url: currentUrl !== "Loading..." ? currentUrl : undefined,
      pageTitle: currentTitle || undefined,
      title: noteTitle.trim() || undefined,
      content: noteContent.trim(),
    });
    setNoteTitle("");
    setNoteContent("");
    setIsCreatingNote(false);
    loadData(currentUrl);
  };

  const handleScrollToHighlight = (id: string) => {
    if (typeof chrome !== "undefined" && chrome.tabs?.query) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const activeTab = tabs[0];
        if (activeTab?.id) {
          chrome.tabs.sendMessage(activeTab.id, {
            type: "SCROLL_TO_HIGHLIGHT",
            payload: { id },
          });
        }
      });
    }
  };

  
  const handleGenerateSummary = () => {
    setIsSummarizing(true);
    if (typeof chrome !== "undefined" && chrome.tabs?.query) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const activeTab = tabs[0];
        if (activeTab?.id) {
          chrome.tabs.sendMessage(activeTab.id, { type: "EXTRACT_CONTENT" }, async (response) => {
            if (chrome.runtime.lastError || !response) {
              setExtractionResult({ title: "Failed", textContent: "Could not communicate with the page. Ensure the page is fully loaded." });
              setIsSummarizing(false);
              return;
            }
            try {
              const res = await fetch("http://localhost:5000/api/summaries", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  url: getCleanUrl(currentUrl),
                  title: response.title || currentTitle,
                  textContent: response.textContent,
                  mode: selectedSummaryMode,
                })
              });
              if (res.ok) {
                const data = await res.json();
                const newSummary = await summaryStore.create({
                  url: getCleanUrl(currentUrl),
                  pageTitle: currentTitle,
                  content: data.content,
                  mode: selectedSummaryMode,
                });
                setSummaries((prev) => [newSummary, ...prev]);
                setShowSummaryPanel(false);
                setExtractionResult({
                  isSummary: true,
                  mode: selectedSummaryMode,
                  title: currentTitle || "Page Summary",
                  textContent: data.content,
                });
              } else {
                let errorMsg = "Server returned an error.";
                try {
                  const errorData = await res.json();
                  if (errorData?.message) errorMsg = errorData.message;
                } catch (e) {}
                setExtractionResult({ title: "Generation Failed", textContent: errorMsg });
              }
            } catch (err) {
              setExtractionResult({ title: "Failed", textContent: "Could not connect to backend server. Make sure it is running on port 5000." });
            }
            setIsSummarizing(false);
          });
        } else {
          setIsSummarizing(false);
        }
      });
    }
  };

  const handleExtractContent = () => {
    setIsExtracting(true);
    if (typeof chrome !== "undefined" && chrome.tabs?.query) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const activeTab = tabs[0];
        if (activeTab?.id) {
          chrome.tabs.sendMessage(activeTab.id, { type: "EXTRACT_CONTENT" }, (response) => {
            if (chrome.runtime.lastError) {
              setExtractionResult({ 
                title: "Failed", 
                textContent: "Could not communicate with the page. Try refreshing the tab to ensure the extension is fully loaded." 
              });
            } else if (response) {
              setExtractionResult(response);
            } else {
              setExtractionResult({ title: "Failed", textContent: "Could not extract content from this page." });
            }
            setIsExtracting(false);
          });
        } else {
          setIsExtracting(false);
        }
      });
    }
  };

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

  if (extractionResult) {
    return (
      <div className="flex flex-col w-[360px] min-h-[420px] max-h-[520px] bg-[#09090b] text-zinc-200 p-4 font-normal border border-zinc-800 rounded-none shadow-xl overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80 mb-3">
          <div className="flex items-center gap-2 min-w-0 pr-2">
            {extractionResult.isSummary ? (
              <>
                <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
                <h1 className="text-sm font-medium text-white truncate">
                  AI Summary
                </h1>
                {extractionResult.mode && (
                  <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 shrink-0">
                    {extractionResult.mode}
                  </span>
                )}
              </>
            ) : (
              <h1 className="text-sm font-medium text-white truncate">
                Reader Mode
              </h1>
            )}
          </div>
          <button
            onClick={() => setExtractionResult(null)}
            className="text-zinc-400 hover:text-white p-1 rounded-md hover:bg-zinc-800 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto pr-1.5 space-y-3">
          {extractionResult.title && (
            <h2 className="text-base font-semibold text-white leading-snug">
              {extractionResult.title}
            </h2>
          )}
          {extractionResult.byline && (
            <p className="text-xs text-zinc-400">By {extractionResult.byline}</p>
          )}
          {extractionResult.isSummary ? (
            <MarkdownRenderer content={extractionResult.textContent || ""} />
          ) : (
            <div className="text-sm text-zinc-300 leading-relaxed space-y-2 whitespace-pre-wrap">
              {extractionResult.textContent}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-[360px] min-h-[420px] bg-[#09090b] text-zinc-200 p-4 font-normal border border-zinc-800 rounded-none shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80 mb-4">
        <div className="flex items-center gap-2">
          <img src="/icon.svg" alt="PageGist Logo" className="w-6 h-6 rounded-sm object-cover" />
          <h1 className="text-lg font-normal text-white tracking-tight">
            PageGist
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
      <div className="space-y-2 mb-4">
                <div>
          <button
            onClick={() => setShowSummaryPanel(!showSummaryPanel)}
            className="w-full flex items-center justify-center gap-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 rounded-md py-2 px-3 text-xs font-normal transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            <span>Summarize Page</span>
          </button>
          
          {showSummaryPanel && (
            <div className="mt-2 bg-zinc-900 border border-zinc-800 rounded-md p-3 space-y-3">
              <div className="flex gap-2">
                {(["quick", "detailed", "study", "simple"] as SummaryMode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => setSelectedSummaryMode(m)}
                    className={`flex-1 py-1.5 px-2 rounded text-[10px] uppercase tracking-wider font-medium transition-colors ${
                      selectedSummaryMode === m
                        ? "bg-blue-600 text-white"
                        : "bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <button
                onClick={handleGenerateSummary}
                disabled={isSummarizing}
                className="w-full py-1.5 bg-zinc-200 hover:bg-white text-zinc-900 font-medium rounded text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSummarizing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {isSummarizing ? "Generating..." : "Generate"}
              </button>
            </div>
          )}
        </div>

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
            onClick={() => setIsCreatingNote(!isCreatingNote)}
            className={`flex items-center justify-center gap-1.5 border rounded-md py-2 px-2.5 text-xs font-normal transition-all ${
              isCreatingNote
                ? "bg-blue-600/20 text-blue-300 border-blue-500/40"
                : "bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-200"
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-blue-400" />
            <span>Note</span>
          </button>
        </div>
      </div>

      {/* Standalone Note Composer */}
      {isCreatingNote && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-md p-3 mb-4 space-y-2">
          <input
            type="text"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder="Note title (optional)"
            className="w-full bg-zinc-950 border border-zinc-800 rounded p-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
          />
          <textarea
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder="Type your standalone note..."
            rows={3}
            className="w-full bg-zinc-950 border border-zinc-800 rounded p-1.5 text-xs text-white focus:outline-none focus:border-blue-500 resize-none font-normal"
          />
          <div className="flex justify-end gap-2 pt-1">
            <button
              onClick={() => setIsCreatingNote(false)}
              className="px-2.5 py-1 text-xs text-zinc-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveNote}
              disabled={!noteContent.trim()}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded text-xs"
            >
              Save Note
            </button>
          </div>
        </div>
      )}

      {/* Recent Annotations & Notes */}
      <div className="flex-1 min-h-[120px] mb-4">
        {annotations.length === 0 && notes.length === 0 && summaries.length === 0 ? (
          <div className="bg-zinc-900/40 border border-dashed border-zinc-800/80 rounded-md p-4 text-center">
            <p className="text-xs text-zinc-400 font-normal">
              No saved items yet
            </p>
            <p className="text-[11px] text-zinc-400 mt-1 font-normal">
              Highlight text or save notes on any page
            </p>
          </div>
        ) : (
          <div className="space-y-4 max-h-[200px] overflow-y-auto pr-1">
            
            {summaries.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[10px] uppercase text-zinc-500 font-medium">AI Summaries</span>
                {summaries.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    onClick={() =>
                      setExtractionResult({
                        isSummary: true,
                        mode: item.mode,
                        title: item.pageTitle || currentTitle || "Page Summary",
                        textContent: item.content,
                      })
                    }
                    className="bg-zinc-900/90 border border-zinc-800/80 border-l-2 border-l-purple-500 rounded-md p-2 text-xs font-normal cursor-pointer hover:bg-zinc-800 transition-colors"
                  >
                    <p className="text-white font-medium flex items-center gap-1.5 mb-1">
                      <Sparkles className="w-3 h-3 text-purple-400" />
                      {item.mode.charAt(0).toUpperCase() + item.mode.slice(1)} Summary
                    </p>
                    <p className="text-zinc-400 line-clamp-2 font-normal">
                      {stripMarkdown(item.content)}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {notes.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[10px] uppercase text-zinc-500 font-medium">Page Notes</span>
                {notes.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                className="bg-zinc-900/90 border border-zinc-800/80 border-l-2 border-l-blue-500 rounded-md p-2 text-xs font-normal"
              >
                {item.title && (
                  <p className="text-white font-normal truncate mb-0.5">
                    {item.title}
                  </p>
                )}
                <p className="text-zinc-300 line-clamp-2 font-normal flex gap-1 items-center">
                  <FileText className="w-3 h-3 text-blue-400" /> {truncateText(item.content, 80)}
                </p>
              </div>
            ))}
              </div>
            )}

            {annotations.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[10px] uppercase text-zinc-500 font-medium">Highlights</span>
                {annotations.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleScrollToHighlight(item.id)}
                className={`bg-zinc-900/90 border border-zinc-800/80 ${
                  COLOR_ACCENTS[item.color] || COLOR_ACCENTS.yellow
                } rounded-md p-2 text-xs font-normal cursor-pointer hover:opacity-80 transition-opacity`}
              >
                <p className="text-zinc-200 line-clamp-2 font-normal">
                  "{truncateText(item.selectedText, 80)}"
                </p>
                {item.note && (
                  <p className="text-[11px] text-blue-300 mt-1 font-normal flex gap-1 items-center">
                    <FileText className="w-3 h-3" /> {item.note}
                  </p>
                )}
              </div>
            ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between">
        <button
          onClick={handleExtractContent}
          disabled={isExtracting}
          className="flex items-center gap-1.5 text-xs font-normal text-zinc-400 hover:text-zinc-200 transition-colors disabled:opacity-50"
        >
          {isExtracting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <BookOpen className="w-3.5 h-3.5" />
          )}
          <span>Reader Mode</span>
        </button>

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
