import React, { useEffect, useRef, useState } from "react";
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
  Play,
  Pause,
  Square,
} from "lucide-react";
import { annotationStore } from "../storage/annotation-store";
import { noteStore } from "../storage/note-store";
import { summaryStore } from "../storage/summary-store";
import { ApiError, generateSummary, synthesizeAudioMp3 } from "../lib/api";
import { Summary, SummaryMode } from "../types/summary";
import { Annotation } from "../types/annotation";
import { Note } from "../types/note";
import { extractDomain, truncateText, htmlToMarkdown } from "../lib/utils";
import { MarkdownRenderer } from "../components/MarkdownRenderer";
import { SpeedSelector } from "../components/SpeedSelector";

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
  yellow: "border-l-2 border-l-yellow-600",
  green: "border-l-2 border-l-green-600",
  blue: "border-l-2 border-l-blue-600",
  pink: "border-l-2 border-l-pink-600",
  orange: "border-l-2 border-l-orange-600",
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

  // Audio playback state (en-IN-NeerjaNeural MP3 via backend)
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioObjectUrlRef = useRef<string | null>(null);
  const audioBlobCacheRef = useRef<Map<string, Blob>>(new Map());
  const audioRequestTokenRef = useRef<number>(0);
  const [speechState, setSpeechState] = useState<"idle" | "loading" | "playing" | "paused">("idle");
  const [speechRate, setSpeechRate] = useState<number>(1);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const revokeActiveAudioUrl = () => {
    if (audioObjectUrlRef.current) {
      URL.revokeObjectURL(audioObjectUrlRef.current);
      audioObjectUrlRef.current = null;
    }
  };

  useEffect(() => {
    const audio = new Audio();
    audioElRef.current = audio;

    const handlePlay = () => setSpeechState("playing");
    const handlePause = () => {
      if (!audio.ended && audioObjectUrlRef.current) {
        setSpeechState("paused");
      }
    };
    const handleEnded = () => {
      setSpeechState("idle");
      revokeActiveAudioUrl();
    };
    const handleError = () => {
      setSpeechState("idle");
      revokeActiveAudioUrl();
      setSpeechError("Could not play audio. Please try again.");
    };

    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);

    return () => {
      audioRequestTokenRef.current += 1;
      audio.pause();
      audio.src = "";
      revokeActiveAudioUrl();
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
    };
  }, []);

  const handleSelectRate = (nextRate: number) => {
    setSpeechRate(nextRate);
    if (audioElRef.current) {
      audioElRef.current.playbackRate = nextRate;
    }
  };

  const handleStopAudio = () => {
    audioRequestTokenRef.current += 1;
    const audio = audioElRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    revokeActiveAudioUrl();
    setSpeechState("idle");
  };

  const playNeerjaMp3 = async (text: string) => {
    const audio = audioElRef.current;
    if (!audio) return;

    const trimmed = text.trim().slice(0, 30000);
    if (!trimmed) {
      setSpeechError("No readable text found on this page.");
      return;
    }

    const token = ++audioRequestTokenRef.current;
    audio.pause();
    revokeActiveAudioUrl();
    setSpeechError(null);
    setSpeechState("loading");

    try {
      const cacheKey = `${trimmed.length}:${trimmed.slice(0, 80)}`;
      let mp3Blob = audioBlobCacheRef.current.get(cacheKey);
      if (!mp3Blob) {
        mp3Blob = await synthesizeAudioMp3(trimmed);
        audioBlobCacheRef.current.set(cacheKey, mp3Blob);
      }
      if (token !== audioRequestTokenRef.current) return;

      const objectUrl = URL.createObjectURL(mp3Blob);
      audioObjectUrlRef.current = objectUrl;
      audio.src = objectUrl;
      audio.playbackRate = speechRate;
      await audio.play();
    } catch (err) {
      if (token !== audioRequestTokenRef.current) return;
      setSpeechState("idle");
      setSpeechError(
        err instanceof ApiError
          ? err.message
          : "Could not reach audio server. Please try again.",
      );
    }
  };

  const handleListen = () => {
    setSpeechError(null);
    const audio = audioElRef.current;
    if (!audio) return;

    if (speechState === "loading") return;

    if (speechState === "playing") {
      audio.pause();
      setSpeechState("paused");
      return;
    }
    if (speechState === "paused") {
      audio.playbackRate = speechRate;
      void audio.play().catch(() => {
        setSpeechState("idle");
        revokeActiveAudioUrl();
      });
      return;
    }

    const summaryText =
      (extractionResult?.isSummary && extractionResult?.textContent) ||
      summaries[0]?.content;

    if (summaryText) {
      void playNeerjaMp3(summaryText);
      return;
    }

    if (typeof chrome !== "undefined" && chrome.tabs?.query) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const activeTab = tabs[0];
        if (!activeTab?.id) return;
        chrome.tabs.sendMessage(activeTab.id, { type: "EXTRACT_CONTENT" }, (response) => {
          if (chrome.runtime.lastError || !response?.textContent) {
            setSpeechError("Could not read page content. Generate a summary first.");
            return;
          }
          void playNeerjaMp3(response.textContent);
        });
      });
    }
  };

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
              const data = await generateSummary({
                url: getCleanUrl(currentUrl),
                title: response.title || currentTitle,
                textContent: response.textContent,
                mode: selectedSummaryMode,
              });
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
            } catch (err) {
              if (err instanceof ApiError) {
                setExtractionResult({
                  title: "Generation Failed",
                  textContent: err.message || "Server returned an error.",
                });
              } else {
                setExtractionResult({
                  title: "Failed",
                  textContent: "Could not connect to the AI summary server. Please try again in a few seconds.",
                });
              }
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
      <div className="flex flex-col w-[360px] min-h-[420px] max-h-[520px] bg-[#f4f7fb] text-zinc-800 font-normal border border-zinc-200 rounded-none shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-blue-200/80 shrink-0">
          <div className="flex items-center gap-2 min-w-0 pr-2">
            {extractionResult.isSummary ? (
              <h1 className="text-sm font-medium text-zinc-950 truncate">
                AI Summary
                {extractionResult.mode && (
                  <span className="text-xs text-blue-700 font-normal ml-1.5 capitalize">
                    · {extractionResult.mode}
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
            onClick={() => setExtractionResult(null)}
            className="text-zinc-500 hover:text-zinc-900 p-1 rounded-md hover:bg-zinc-100 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overflow-x-hidden min-w-0 p-3.5 space-y-3">
          {!extractionResult.isSummary &&
            (extractionResult.title || extractionResult.byline) && (
            <div className="bg-white border border-zinc-200/80 rounded-lg p-3 shadow-sm space-y-1 min-w-0 break-words [overflow-wrap:anywhere]">
              {extractionResult.title && (
                <h2 className="text-sm font-medium text-zinc-950 leading-snug break-words">
                  {extractionResult.title}
                </h2>
              )}
              {extractionResult.byline && (
                <p className="text-[11px] text-zinc-500 break-words">By {extractionResult.byline}</p>
              )}
            </div>
          )}
          <div className="bg-white border border-zinc-200/80 rounded-lg p-3.5 shadow-sm min-w-0 break-words [overflow-wrap:anywhere]">
            <MarkdownRenderer
              content={
                extractionResult.isSummary
                  ? extractionResult.textContent || ""
                  : extractionResult.content
                    ? htmlToMarkdown(extractionResult.content)
                    : extractionResult.textContent || ""
              }
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-[360px] min-h-[420px] bg-[#f4f7fb] text-zinc-800 p-4 font-normal border border-zinc-200 rounded-none shadow-sm overflow-x-hidden">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-zinc-200 mb-4">
        <div className="flex items-center gap-2">
          <img src="/icon.svg" alt="PageGist Logo" className="w-6 h-6 rounded-sm object-cover" />
          <h1 className="text-lg font-normal text-zinc-950 tracking-tight">
            PageGist
          </h1>
        </div>
        <button
          onClick={openOptions}
          className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-md transition-colors"
          title="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* Current Page */}
      <div className="mb-4">
        <span className="text-[11px] font-normal uppercase tracking-wider text-zinc-500 block mb-1">
          Current Page
        </span>
        <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-md p-2.5 shadow-sm">
          <p className="text-xs font-normal text-zinc-900 truncate">
            {currentTitle || "Active Tab"}
          </p>
          <p className="text-[11px] text-zinc-500 truncate mt-0.5 font-normal">
            {extractDomain(currentUrl)}
          </p>
        </div>
      </div>

      {/* Main Action Buttons */}
      <div className="space-y-2 mb-4">
                <div>
          <button
            onClick={() => setShowSummaryPanel(!showSummaryPanel)}
            className="w-full flex items-center justify-center gap-2 bg-blue-100/80 hover:bg-blue-200/70 text-blue-800 border border-blue-300 rounded-md py-2 px-3 text-xs font-normal transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-700" />
            <span>Summarize Page</span>
          </button>
          
          {showSummaryPanel && (
            <div className="mt-2 bg-zinc-50 border border-zinc-200 rounded-md p-3 space-y-3">
              <div className="flex gap-2">
                {(["quick", "detailed", "study", "simple"] as SummaryMode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => setSelectedSummaryMode(m)}
                    className={`flex-1 py-1.5 px-2 rounded text-[10px] uppercase tracking-wider font-medium transition-colors ${
                      selectedSummaryMode === m
                        ? "bg-blue-600 text-white"
                        : "bg-white border border-zinc-200 text-zinc-600 hover:text-zinc-900"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <button
                onClick={handleGenerateSummary}
                disabled={isSummarizing}
                className="w-full py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSummarizing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {isSummarizing ? "Generating..." : "Generate"}
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={handleListen}
            className={`flex items-center justify-center gap-1.5 border rounded-md py-2 px-2.5 text-xs font-normal transition-all ${
              speechState !== "idle"
                ? "bg-blue-50 text-blue-700 border-blue-200"
                : "bg-zinc-50 hover:bg-zinc-100 border-zinc-200 text-zinc-700"
            }`}
            title={
              summaries.length > 0 || extractionResult?.isSummary
                ? "Listen to summary"
                : "Listen to page content"
            }
          >
            {speechState === "loading" ? (
              <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin" />
            ) : speechState === "playing" ? (
              <Pause className="w-3.5 h-3.5 text-blue-600" />
            ) : speechState === "paused" ? (
              <Play className="w-3.5 h-3.5 text-blue-600" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-blue-600" />
            )}
            <span>
              {speechState === "loading"
                ? "Loading..."
                : speechState === "playing"
                  ? "Pause"
                  : speechState === "paused"
                    ? "Resume"
                    : "Listen"}
            </span>
          </button>
          <button
            onClick={() => setIsCreatingNote(!isCreatingNote)}
            className={`flex items-center justify-center gap-1.5 border rounded-md py-2 px-2.5 text-xs font-normal transition-all ${
              isCreatingNote
                ? "bg-blue-50 text-blue-700 border-blue-200"
                : "bg-zinc-50 hover:bg-zinc-100 border-zinc-200 text-zinc-700"
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            <span>Note</span>
          </button>
        </div>
      </div>

      {(speechState !== "idle" || speechError) && (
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
                  onChange={handleSelectRate}
                  direction="down"
                  size="xs"
                />
                <button
                  onClick={handleStopAudio}
                  className="p-1 text-zinc-500 hover:text-red-600 rounded hover:bg-white"
                  title="Stop audio"
                >
                  <Square className="w-3 h-3 fill-current" />
                </button>
              </>
            )}
            {speechError && (
              <button
                onClick={() => setSpeechError(null)}
                className="p-0.5 text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Standalone Note Composer */}
      {isCreatingNote && (
        <div className="bg-zinc-50 border border-zinc-200 rounded-md p-3 mb-4 space-y-2">
          <input
            type="text"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder="Note title (optional)"
            className="w-full bg-white border border-zinc-200 rounded p-1.5 text-xs text-zinc-900 focus:outline-none focus:border-blue-500"
          />
          <textarea
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder="Type your standalone note..."
            rows={3}
            className="w-full bg-white border border-zinc-200 rounded p-1.5 text-xs text-zinc-900 focus:outline-none focus:border-blue-500 resize-none font-normal"
          />
          <div className="flex justify-end gap-2 pt-1">
            <button
              onClick={() => setIsCreatingNote(false)}
              className="px-2.5 py-1 text-xs text-zinc-500 hover:text-zinc-900"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveNote}
              disabled={!noteContent.trim()}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded text-xs"
            >
              Save Note
            </button>
          </div>
        </div>
      )}

      {/* Recent Annotations & Notes */}
      <div className="flex-1 min-h-[120px] mb-4">
        {annotations.length === 0 && notes.length === 0 && summaries.length === 0 ? (
          <div className="bg-zinc-50 border border-dashed border-zinc-200 rounded-md p-4 text-center">
            <p className="text-xs text-zinc-600 font-normal">
              No saved items yet
            </p>
            <p className="text-[11px] text-zinc-500 mt-1 font-normal">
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
                <span className="text-[10px] uppercase text-zinc-500 font-medium">Page Notes</span>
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
                <span className="text-[10px] uppercase text-zinc-500 font-medium">Highlights</span>
                {annotations.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleScrollToHighlight(item.id)}
                className={`bg-white/80 backdrop-blur-sm border border-zinc-200/80 ${
                  COLOR_ACCENTS[item.color] || COLOR_ACCENTS.yellow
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
        )}
      </div>

      {/* Footer Navigation */}
      <div className="pt-3 border-t border-zinc-200 flex items-center justify-between">
        <button
          onClick={handleExtractContent}
          disabled={isExtracting}
          className="flex items-center gap-1.5 text-xs font-normal text-zinc-600 hover:text-zinc-900 transition-colors disabled:opacity-50"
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
          className="flex items-center gap-1 text-xs font-normal text-blue-700 hover:text-blue-800 transition-colors"
        >
          <span>Open Dashboard</span>
          <ExternalLink className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
