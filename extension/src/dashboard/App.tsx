import React, { useEffect, useRef, useState } from "react";
import {
  Search,
  Highlighter,
  FileText,
  Sparkles,
  ExternalLink,
  Trash2,
  Globe,
  X,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Download,
  Copy,
  Check,
  User,
  Maximize2,
  Minimize2,
  UploadCloud,
  RefreshCw,
  Volume2,
  Pause,
  Play,
  Square,
  SkipBack,
  SkipForward,
  Loader2,
} from "lucide-react";
import JSZip from "jszip";
import { annotationStore } from "../storage/annotation-store";
import { noteStore } from "../storage/note-store";
import { summaryStore } from "../storage/summary-store";
import { Annotation } from "../types/annotation";
import { Note } from "../types/note";
import { Summary } from "../types/summary";
import { extractDomain, formatDate, extractRoute } from "../lib/utils";
import { syncLocalData, synthesizeAudioMp3 } from "../lib/api";
import { STORAGE_KEYS } from "../config/constants";
import { MarkdownRenderer } from "../components/MarkdownRenderer";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Filler,
} from "chart.js";
import { Doughnut, Bar, Line } from "react-chartjs-2";

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Filler,
);

type TabType = "all" | "highlights" | "notes" | "summaries" | "profile";

const COLOR_STYLES: Record<
  string,
  { bg: string; border: string; badgeBg: string; text: string; hoverBorder: string }
> = {
  yellow: {
    bg: "bg-yellow-100/80",
    border: "border-yellow-500",
    badgeBg: "bg-yellow-500",
    text: "text-yellow-800",
    hoverBorder: "hover:border-yellow-600",
  },
  green: {
    bg: "bg-green-100/70",
    border: "border-green-600",
    badgeBg: "bg-green-600",
    text: "text-green-800",
    hoverBorder: "hover:border-green-600",
  },
  blue: {
    bg: "bg-blue-100/70",
    border: "border-blue-600",
    badgeBg: "bg-blue-600",
    text: "text-blue-800",
    hoverBorder: "hover:border-blue-600",
  },
  pink: {
    bg: "bg-pink-100/70",
    border: "border-pink-600",
    badgeBg: "bg-pink-600",
    text: "text-pink-800",
    hoverBorder: "hover:border-pink-600",
  },
  orange: {
    bg: "bg-orange-100/70",
    border: "border-orange-500",
    badgeBg: "bg-orange-500",
    text: "text-orange-800",
    hoverBorder: "hover:border-orange-600",
  },
};

interface WebsiteGroup {
  domain: string;
  sampleUrl?: string;
  pageTitles: string[];
  annotations: Annotation[];
  notes: Note[];
  summaries: Summary[];
  latestTimestamp: number;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>("profile");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [summaries, setSummaries] = useState<Summary[]>([]);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [expandedSummaries, setExpandedSummaries] = useState<Record<string, boolean>>({});
  const [fullScreenSummary, setFullScreenSummary] = useState<Summary | null>(null);
  const [isFullScreenVisible, setIsFullScreenVisible] = useState<boolean>(false);
  const [fullScreenOriginRect, setFullScreenOriginRect] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
  } | null>(null);
  const fullScreenCloseTimerRef = useRef<number | null>(null);
  const [isFullScreenHeaderVisible, setIsFullScreenHeaderVisible] = useState<boolean>(true);
  const lastFullScreenScrollTopRef = useRef<number>(0);
  const [copiedFullScreen, setCopiedFullScreen] = useState<boolean>(false);
  const [downloadingSummaryId, setDownloadingSummaryId] = useState<string | null>(null);
  const [exportProgress, setExportProgress] = useState<{
    label: string;
    step: string;
    completed: number;
    total: number;
    status: "running" | "done";
  } | null>(null);
  const exportDoneTimerRef = useRef<number | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioBlobCacheRef = useRef<Map<string, Blob>>(new Map());
  const audioObjectUrlRef = useRef<string | null>(null);
  const audioRequestTokenRef = useRef<number>(0);
  const [playingSummaryId, setPlayingSummaryId] = useState<string | null>(null);
  const [speechState, setSpeechState] = useState<"idle" | "loading" | "playing" | "paused">("idle");
  const [speechRate, setSpeechRate] = useState<number>(1);
  const [audioProgress, setAudioProgress] = useState<{ current: number; duration: number }>({
    current: 0,
    duration: 0,
  });
  const [renderedAudioSummary, setRenderedAudioSummary] = useState<Summary | null>(null);
  const [isAudioBarVisible, setIsAudioBarVisible] = useState<boolean>(false);
  const audioBarCloseTimerRef = useRef<number | null>(null);
  const autoExpandedSummaryIdRef = useRef<string | null>(null);
  const closeFullScreenSummaryRef = useRef<() => void>(() => {});
  const isAudioPlayingForFullScreenRef = useRef<boolean>(false);
  const [syncState, setSyncState] = useState<"idle" | "syncing" | "success" | "error">("idle");
  const [syncLabel, setSyncLabel] = useState<string>("Sync");
  const [copiedDomain, setCopiedDomain] = useState<string | null>(null);
  const [copiedRoute, setCopiedRoute] = useState<string | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    variant?: "danger" | "primary";
    onConfirm: () => void;
  } | null>(null);

  const revokeActiveAudioUrl = () => {
    if (audioObjectUrlRef.current) {
      URL.revokeObjectURL(audioObjectUrlRef.current);
      audioObjectUrlRef.current = null;
    }
  };

  const getSummaryAudioBlob = async (summary: Summary): Promise<Blob> => {
    const cached = audioBlobCacheRef.current.get(summary.id);
    if (cached) return cached;
    const blob = await synthesizeAudioMp3(summary.content);
    audioBlobCacheRef.current.set(summary.id, blob);
    return blob;
  };

  const finishAudioSession = () => {
    setSpeechState("idle");
    setPlayingSummaryId(null);
    setAudioProgress({ current: 0, duration: 0 });
    revokeActiveAudioUrl();
    if (autoExpandedSummaryIdRef.current !== null) {
      autoExpandedSummaryIdRef.current = null;
      closeFullScreenSummaryRef.current();
    }
  };

  useEffect(() => {
    const audio = new Audio();
    audioElRef.current = audio;

    const handleTimeUpdate = () => {
      setAudioProgress({
        current: audio.currentTime || 0,
        duration: Number.isFinite(audio.duration) ? audio.duration : 0,
      });
    };
    const handleLoadedMetadata = () => {
      setAudioProgress({
        current: audio.currentTime || 0,
        duration: Number.isFinite(audio.duration) ? audio.duration : 0,
      });
    };
    const handlePlay = () => setSpeechState("playing");
    const handlePause = () => {
      if (!audio.ended && audioObjectUrlRef.current) {
        setSpeechState("paused");
      }
    };
    const handleEnded = () => {
      finishAudioSession();
    };
    const handleError = () => {
      finishAudioSession();
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);

    return () => {
      audio.pause();
      audio.src = "";
      revokeActiveAudioUrl();
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
    };
  }, []);

  const SPEECH_RATES = [1, 1.25, 1.5, 2, 0.75];

  const handleCycleSpeechRate = () => {
    const idx = SPEECH_RATES.indexOf(speechRate);
    const nextRate = SPEECH_RATES[(idx + 1) % SPEECH_RATES.length];
    setSpeechRate(nextRate);
    if (audioElRef.current) {
      audioElRef.current.playbackRate = nextRate;
    }
  };

  const formatAudioTime = (seconds: number): string => {
    if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleToggleSummarySpeech = async (summary: Summary) => {
    const audio = audioElRef.current;
    if (!audio) return;

    if (playingSummaryId === summary.id) {
      if (speechState === "playing") {
        audio.pause();
        setSpeechState("paused");
        return;
      }
      if (speechState === "paused") {
        audio.playbackRate = speechRate;
        await audio.play().catch(() => finishAudioSession());
        return;
      }
      if (speechState === "loading") {
        return;
      }
    }

    const token = ++audioRequestTokenRef.current;
    audio.pause();
    revokeActiveAudioUrl();
    setPlayingSummaryId(summary.id);
    setSpeechState("loading");
    setAudioProgress({ current: 0, duration: 0 });

    if (fullScreenSummary?.id !== summary.id) {
      autoExpandedSummaryIdRef.current = summary.id;
      openFullScreenSummary(summary);
    }

    try {
      const mp3Blob = await getSummaryAudioBlob(summary);
      if (token !== audioRequestTokenRef.current) return;

      const objectUrl = URL.createObjectURL(mp3Blob);
      audioObjectUrlRef.current = objectUrl;
      audio.src = objectUrl;
      audio.playbackRate = speechRate;
      await audio.play();
    } catch (err) {
      if (token !== audioRequestTokenRef.current) return;
      console.error("[PageGist] Failed to play en-IN-NeerjaNeural audio:", err);
      finishAudioSession();
    }
  };

  const handleSeekAudio = (seconds: number) => {
    const audio = audioElRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const clamped = Math.max(0, Math.min(seconds, audio.duration));
    audio.currentTime = clamped;
    setAudioProgress({ current: clamped, duration: audio.duration });
  };

  const handleStopSpeech = () => {
    audioRequestTokenRef.current += 1;
    const audio = audioElRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    finishAudioSession();
  };

  const activeAudioSummary = playingSummaryId
    ? summaries.find((s) => s.id === playingSummaryId) ?? null
    : null;

  useEffect(() => {
    if (activeAudioSummary && speechState !== "idle") {
      if (audioBarCloseTimerRef.current !== null) {
        window.clearTimeout(audioBarCloseTimerRef.current);
        audioBarCloseTimerRef.current = null;
      }
      setRenderedAudioSummary(activeAudioSummary);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsAudioBarVisible(true);
        });
      });
      return () => cancelAnimationFrame(raf);
    }

    setIsAudioBarVisible(false);
    if (audioBarCloseTimerRef.current !== null) {
      window.clearTimeout(audioBarCloseTimerRef.current);
    }
    audioBarCloseTimerRef.current = window.setTimeout(() => {
      setRenderedAudioSummary(null);
      audioBarCloseTimerRef.current = null;
    }, 320);
  }, [activeAudioSummary, speechState]);

  const tabsContainerRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<TabType, HTMLButtonElement | null>>({
    all: null,
    highlights: null,
    notes: null,
    summaries: null,
    profile: null,
  });
  const [tabIndicator, setTabIndicator] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });

  useEffect(() => {
    const updateIndicator = () => {
      if (activeTab === "profile") {
        setTabIndicator({ left: 0, width: 0 });
        return;
      }
      const container = tabsContainerRef.current;
      const activeEl = tabRefs.current[activeTab];
      if (!container || !activeEl) return;
      const containerRect = container.getBoundingClientRect();
      const activeRect = activeEl.getBoundingClientRect();
      setTabIndicator({
        left: activeRect.left - containerRect.left,
        width: activeRect.width,
      });
    };
    updateIndicator();
    window.addEventListener("resize", updateIndicator);
    return () => window.removeEventListener("resize", updateIndicator);
  }, [activeTab, annotations.length, notes.length, summaries.length]);

  const loadData = async () => {
    const annList = await annotationStore.getAll();
    const noteList = await noteStore.getAll();
    const sumList = await summaryStore.getAll();
    setAnnotations(annList.sort((a, b) => b.createdAt - a.createdAt));
    setNotes(noteList.sort((a, b) => b.createdAt - a.createdAt));
    setSummaries(sumList.sort((a, b) => b.createdAt - a.createdAt));
  };

  useEffect(() => {
    loadData();

    if (typeof chrome !== "undefined" && chrome.storage?.onChanged) {
      const watchedKeys = new Set<string>([
        STORAGE_KEYS.ANNOTATIONS,
        STORAGE_KEYS.NOTES,
        STORAGE_KEYS.SUMMARIES,
      ]);
      const handleStorageChange = (
        changes: Record<string, chrome.storage.StorageChange>,
        areaName: string,
      ) => {
        if (areaName !== "local") return;
        if (Object.keys(changes).some((key) => watchedKeys.has(key))) {
          loadData();
        }
      };
      chrome.storage.onChanged.addListener(handleStorageChange);
      return () => chrome.storage.onChanged.removeListener(handleStorageChange);
    }
  }, []);

  const handleSyncToBackend = async () => {
    if (syncState === "syncing") return;
    setSyncState("syncing");
    setSyncLabel("Syncing...");
    try {
      const res = await syncLocalData({ annotations, notes, summaries });
      const totalSynced =
        res.synced.annotations + res.synced.notes + res.synced.summaries;
      setSyncState("success");
      setSyncLabel(totalSynced > 0 ? `Synced ${totalSynced}` : "Up to date");
      setTimeout(() => {
        setSyncState("idle");
        setSyncLabel("Sync");
      }, 3000);
    } catch {
      setSyncState("error");
      setSyncLabel("Sync failed");
      setTimeout(() => {
        setSyncState("idle");
        setSyncLabel("Sync");
      }, 3000);
    }
  };

  const openFullScreenSummary = (summary: Summary) => {
    if (fullScreenCloseTimerRef.current !== null) {
      window.clearTimeout(fullScreenCloseTimerRef.current);
      fullScreenCloseTimerRef.current = null;
    }
    const el = document.getElementById(`item-${summary.id}`);
    const rect = el ? el.getBoundingClientRect() : null;
    setFullScreenOriginRect(
      rect
        ? { top: rect.top, left: rect.left, width: rect.width, height: rect.height }
        : null,
    );
    setIsFullScreenVisible(false);
    setIsFullScreenHeaderVisible(true);
    lastFullScreenScrollTopRef.current = 0;
    setFullScreenSummary(summary);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsFullScreenVisible(true);
      });
    });
  };

  const closeFullScreenSummary = () => {
    if (fullScreenSummary) {
      const el = document.getElementById(`item-${fullScreenSummary.id}`);
      const rect = el ? el.getBoundingClientRect() : null;
      if (rect) {
        setFullScreenOriginRect({
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        });
      }
    }
    setIsFullScreenVisible(false);
    if (fullScreenCloseTimerRef.current !== null) {
      window.clearTimeout(fullScreenCloseTimerRef.current);
    }
    fullScreenCloseTimerRef.current = window.setTimeout(() => {
      setFullScreenSummary(null);
      setFullScreenOriginRect(null);
      fullScreenCloseTimerRef.current = null;
    }, 320);
  };

  closeFullScreenSummaryRef.current = closeFullScreenSummary;
  isAudioPlayingForFullScreenRef.current = Boolean(
    fullScreenSummary &&
      playingSummaryId === fullScreenSummary.id &&
      speechState !== "idle",
  );

  useEffect(() => {
    if (!fullScreenSummary) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isAudioPlayingForFullScreenRef.current) {
        closeFullScreenSummary();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.paddingRight = prevBodyPaddingRight;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [fullScreenSummary]);

  const handleDeleteAnnotation = (id: string) => {
    setConfirmDialog({
      title: "Delete Highlight",
      message: "Are you sure you want to delete this highlight? This action cannot be undone.",
      confirmLabel: "Delete",
      variant: "danger",
      onConfirm: async () => {
        await annotationStore.delete(id);
        loadData();
      },
    });
  };

  const handleDeleteNote = (id: string) => {
    setConfirmDialog({
      title: "Delete Note",
      message: "Are you sure you want to delete this note? This action cannot be undone.",
      confirmLabel: "Delete",
      variant: "danger",
      onConfirm: async () => {
        await noteStore.delete(id);
        loadData();
      },
    });
  };

  const handleDeleteSummary = (id: string) => {
    setConfirmDialog({
      title: "Delete AI Summary",
      message: "Are you sure you want to delete this summary? This action cannot be undone.",
      confirmLabel: "Delete",
      variant: "danger",
      onConfirm: async () => {
        await summaryStore.delete(id);
        if (fullScreenSummary?.id === id) {
          closeFullScreenSummary();
        }
        loadData();
      },
    });
  };

  const toggleSummaryExpanded = (id: string) => {
    setExpandedSummaries((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyFullScreenSummary = async (summary: Summary) => {
    try {
      await navigator.clipboard.writeText(summary.content);
      setCopiedFullScreen(true);
      setTimeout(() => setCopiedFullScreen(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const finishExportProgress = (label: string, total: number) => {
    setExportProgress({
      label,
      step: "Download started!",
      completed: total,
      total,
      status: "done",
    });
    if (exportDoneTimerRef.current !== null) {
      window.clearTimeout(exportDoneTimerRef.current);
    }
    exportDoneTimerRef.current = window.setTimeout(() => {
      setExportProgress(null);
      exportDoneTimerRef.current = null;
    }, 2400);
  };

  const executeDownloadFullScreenSummary = async (summary: Summary) => {
    if (downloadingSummaryId) return;
    if (exportDoneTimerRef.current !== null) {
      window.clearTimeout(exportDoneTimerRef.current);
      exportDoneTimerRef.current = null;
    }

    const title = summary.pageTitle ? `# ${summary.pageTitle}\n\n` : "";
    const meta = `Mode: ${summary.mode.toUpperCase()} | URL: ${summary.url}\n\n`;
    const markdownContent = `${title}${meta}${summary.content}`;
    const label = summary.pageTitle || extractDomain(summary.url) || "Summary";
    const safeName = (summary.pageTitle || extractDomain(summary.url) || "summary")
      .toLowerCase()
      .replace(/[^a-z0-9.-]+/g, "-")
      .replace(/^-|-$/g, "");

    setDownloadingSummaryId(summary.id);
    setExportProgress({
      label,
      step: "Generating audio 1 of 1...",
      completed: 0,
      total: 2,
      status: "running",
    });
    try {
      const zip = new JSZip();
      zip.file(`${safeName}-summary.md`, markdownContent);

      try {
        const mp3Blob = await getSummaryAudioBlob(summary);
        zip.file(`${safeName}-summary.mp3`, mp3Blob);
      } catch (err) {
        console.warn("[PageGist] Failed to synthesize MP3, exporting Markdown only in zip:", err);
      }

      setExportProgress({
        label,
        step: "Packing .zip archive...",
        completed: 1,
        total: 2,
        status: "running",
      });
      const zipBlob = await zip.generateAsync({ type: "blob" });
      triggerBlobDownload(zipBlob, `${safeName}-summary.zip`);
      finishExportProgress(label, 2);
    } finally {
      setDownloadingSummaryId((current) => (current === summary.id ? null : current));
    }
  };

  const handleDownloadFullScreenSummary = (summary: Summary) => {
    const label = summary.pageTitle || extractDomain(summary.url) || "this summary";
    setConfirmDialog({
      title: "Export Summary (.zip)",
      message: `Download a .zip containing both the Markdown summary (.md) and audio narration (.mp3) for "${label}"?`,
      confirmLabel: "Download .zip",
      variant: "primary",
      onConfirm: () => {
        void executeDownloadFullScreenSummary(summary);
      },
    });
  };

  const buildSiteMarkdown = (group: WebsiteGroup): string => {
    const lines: string[] = [
      `# ${group.domain}`,
      "",
      `Exported from PageGist on ${formatDate(Date.now())}`,
      "",
    ];

    if (group.annotations.length > 0) {
      lines.push("## Highlights", "");
      group.annotations.forEach((a) => {
        lines.push(`> "${a.selectedText}"`);
        if (a.note) lines.push(`> — *Note:* ${a.note}`);
        lines.push(
          `> *Source:* ${a.url} (${formatDate(a.createdAt)})`,
          "",
        );
      });
    }

    if (group.notes.length > 0) {
      lines.push("## Notes", "");
      group.notes.forEach((n) => {
        if (n.title) lines.push(`### ${n.title}`);
        lines.push(n.content, "");
        if (n.url) lines.push(`*Source:* ${n.url} (${formatDate(n.createdAt)})`, "");
      });
    }

    if (group.summaries.length > 0) {
      lines.push("## AI Summaries", "");
      group.summaries.forEach((s) => {
        const heading = s.pageTitle
          ? `### ${s.pageTitle} (${s.mode})`
          : `### ${s.mode.toUpperCase()} Summary`;
        lines.push(heading, "", s.content, "");
        if (s.url) lines.push(`*Source:* ${s.url} (${formatDate(s.createdAt)})`, "");
      });
    }

    return lines.join("\n").trim() + "\n";
  };

  const buildSummaryAudioFilename = (summary: Summary, index: number): string => {
    const raw = (summary.pageTitle || summary.mode || "summary")
      .toLowerCase()
      .replace(/[^a-z0-9.-]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60);
    return `audio/${String(index + 1).padStart(2, "0")}-${raw || "summary"}.mp3`;
  };

  const triggerBlobDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const executeDownloadSiteMarkdown = async (group: WebsiteGroup) => {
    if (downloadingSummaryId) return;
    if (exportDoneTimerRef.current !== null) {
      window.clearTimeout(exportDoneTimerRef.current);
      exportDoneTimerRef.current = null;
    }

    const md = buildSiteMarkdown(group);
    const safeDomain = group.domain.replace(/[^a-zA-Z0-9.-]/g, "_");

    if (group.summaries.length === 0) {
      triggerBlobDownload(
        new Blob([md], { type: "text/markdown;charset=utf-8" }),
        `${safeDomain}-pagegist.md`,
      );
      return;
    }

    const totalSteps = group.summaries.length + 1;
    setDownloadingSummaryId(`site:${group.domain}`);
    setExportProgress({
      label: group.domain,
      step: `Generating audio 1 of ${group.summaries.length}...`,
      completed: 0,
      total: totalSteps,
      status: "running",
    });
    try {
      const zip = new JSZip();
      zip.file(`${safeDomain}-pagegist.md`, md);

      for (let i = 0; i < group.summaries.length; i++) {
        const s = group.summaries[i];
        setExportProgress({
          label: group.domain,
          step: `Generating audio ${i + 1} of ${group.summaries.length}...`,
          completed: i,
          total: totalSteps,
          status: "running",
        });
        try {
          const mp3Blob = await getSummaryAudioBlob(s);
          zip.file(buildSummaryAudioFilename(s, i), mp3Blob);
        } catch (err) {
          console.warn(`[PageGist] Failed to synthesize MP3 for summary ${s.id}:`, err);
        }
      }

      setExportProgress({
        label: group.domain,
        step: "Packing .zip archive...",
        completed: group.summaries.length,
        total: totalSteps,
        status: "running",
      });
      const zipBlob = await zip.generateAsync({ type: "blob" });
      triggerBlobDownload(zipBlob, `${safeDomain}-pagegist.zip`);
      finishExportProgress(group.domain, totalSteps);
    } finally {
      setDownloadingSummaryId((current) =>
        current === `site:${group.domain}` ? null : current,
      );
    }
  };

  const handleDownloadSiteMarkdown = (group: WebsiteGroup) => {
    const hasSummaries = group.summaries.length > 0;
    setConfirmDialog({
      title: hasSummaries ? "Export Site (.zip)" : "Export Site as Markdown",
      message: hasSummaries
        ? `Download a .zip containing ${group.domain}-pagegist.md and ${group.summaries.length} separate MP3 audio ${group.summaries.length === 1 ? "summary" : "summaries"}?`
        : `Download the Markdown export for ${group.domain}?`,
      confirmLabel: hasSummaries ? "Download .zip" : "Download",
      variant: "primary",
      onConfirm: () => {
        void executeDownloadSiteMarkdown(group);
      },
    });
  };

  const handleCopySiteMarkdown = async (group: WebsiteGroup) => {
    const md = buildSiteMarkdown(group);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedDomain(group.domain);
      setTimeout(() => setCopiedDomain(null), 2000);
    } catch {
      // Fallback if clipboard permission is unavailable
      handleDownloadSiteMarkdown(group);
    }
  };

  const buildRouteMarkdown = (
    domain: string,
    route: string,
    items: {
      annotations: Annotation[];
      notes: Note[];
      summaries: Summary[];
    },
  ): string => {
    const lines: string[] = [
      `# ${domain}${route === "/" ? "" : route}`,
      "",
      `Exported from PageGist on ${formatDate(Date.now())}`,
      "",
    ];

    if (items.annotations.length > 0) {
      lines.push("## Highlights", "");
      items.annotations.forEach((a) => {
        lines.push(`> "${a.selectedText}"`);
        if (a.note) lines.push(`> — *Note:* ${a.note}`);
        lines.push(`> *Source:* ${a.url} (${formatDate(a.createdAt)})`, "");
      });
    }

    if (items.notes.length > 0) {
      lines.push("## Notes", "");
      items.notes.forEach((n) => {
        if (n.title) lines.push(`### ${n.title}`);
        lines.push(n.content, "");
        if (n.url) lines.push(`*Source:* ${n.url} (${formatDate(n.createdAt)})`, "");
      });
    }

    if (items.summaries.length > 0) {
      lines.push("## AI Summaries", "");
      items.summaries.forEach((s) => {
        const heading = s.pageTitle
          ? `### ${s.pageTitle} (${s.mode})`
          : `### ${s.mode.toUpperCase()} Summary`;
        lines.push(heading, "", s.content, "");
        if (s.url) lines.push(`*Source:* ${s.url} (${formatDate(s.createdAt)})`, "");
      });
    }

    return lines.join("\n").trim() + "\n";
  };

  const executeDownloadRouteMarkdown = async (
    domain: string,
    route: string,
    items: { annotations: Annotation[]; notes: Note[]; summaries: Summary[] },
  ) => {
    if (downloadingSummaryId) return;
    if (exportDoneTimerRef.current !== null) {
      window.clearTimeout(exportDoneTimerRef.current);
      exportDoneTimerRef.current = null;
    }

    const md = buildRouteMarkdown(domain, route, items);
    const safeName = `${domain}${route}`.replace(/[^a-zA-Z0-9.-]/g, "_");

    if (items.summaries.length === 0) {
      triggerBlobDownload(
        new Blob([md], { type: "text/markdown;charset=utf-8" }),
        `${safeName}-pagegist.md`,
      );
      return;
    }

    const key = `route:${domain}${route}`;
    const label = `${domain}${route}`;
    const totalSteps = items.summaries.length + 1;
    setDownloadingSummaryId(key);
    setExportProgress({
      label,
      step: `Generating audio 1 of ${items.summaries.length}...`,
      completed: 0,
      total: totalSteps,
      status: "running",
    });
    try {
      const zip = new JSZip();
      zip.file(`${safeName}-pagegist.md`, md);

      for (let i = 0; i < items.summaries.length; i++) {
        const s = items.summaries[i];
        setExportProgress({
          label,
          step: `Generating audio ${i + 1} of ${items.summaries.length}...`,
          completed: i,
          total: totalSteps,
          status: "running",
        });
        try {
          const mp3Blob = await getSummaryAudioBlob(s);
          zip.file(buildSummaryAudioFilename(s, i), mp3Blob);
        } catch (err) {
          console.warn(`[PageGist] Failed to synthesize MP3 for summary ${s.id}:`, err);
        }
      }

      setExportProgress({
        label,
        step: "Packing .zip archive...",
        completed: items.summaries.length,
        total: totalSteps,
        status: "running",
      });
      const zipBlob = await zip.generateAsync({ type: "blob" });
      triggerBlobDownload(zipBlob, `${safeName}-pagegist.zip`);
      finishExportProgress(label, totalSteps);
    } finally {
      setDownloadingSummaryId((current) => (current === key ? null : current));
    }
  };

  const handleDownloadRouteMarkdown = (
    domain: string,
    route: string,
    items: { annotations: Annotation[]; notes: Note[]; summaries: Summary[] },
  ) => {
    const hasSummaries = items.summaries.length > 0;
    setConfirmDialog({
      title: hasSummaries ? "Export Route (.zip)" : "Export Route as Markdown",
      message: hasSummaries
        ? `Download a .zip containing the Markdown export and ${items.summaries.length} separate MP3 audio ${items.summaries.length === 1 ? "summary" : "summaries"} for ${domain}${route}?`
        : `Download the Markdown export for ${domain}${route}?`,
      confirmLabel: hasSummaries ? "Download .zip" : "Download",
      variant: "primary",
      onConfirm: () => {
        void executeDownloadRouteMarkdown(domain, route, items);
      },
    });
  };

  const handleCopyRouteMarkdown = async (
    domain: string,
    route: string,
    items: { annotations: Annotation[]; notes: Note[]; summaries: Summary[] },
  ) => {
    const md = buildRouteMarkdown(domain, route, items);
    const key = `${domain}${route}`;
    try {
      await navigator.clipboard.writeText(md);
      setCopiedRoute(key);
      setTimeout(() => setCopiedRoute(null), 2000);
    } catch {
      handleDownloadRouteMarkdown(domain, route, items);
    }
  };

  const toggleGroupExpanded = (domain: string) => {
    setExpandedGroups((prev) => ({ ...prev, [domain]: !prev[domain] }));
  };

  const jumpToItem = (tab: TabType, domain: string, itemId: string) => {
    setActiveTab(tab);
    setExpandedGroups((prev) => ({ ...prev, [domain]: true }));
    setSearchQuery("");
    setIsSearchOpen(false);
    setHighlightedItemId(itemId);
    setTimeout(() => {
      const el = document.getElementById(`item-${itemId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 80);
    setTimeout(() => setHighlightedItemId(null), 2200);
  };

  // Global search filtering across text, notes, titles, URLs, colors, and date
  const q = searchQuery.toLowerCase().trim();

  const matchesSearch = (text?: string) =>
    text ? text.toLowerCase().includes(q) : false;

  const matchesDate = (timestamp: number) => {
    if (!q) return false;
    const formatted = formatDate(timestamp).toLowerCase();
    const iso = new Date(timestamp).toISOString().toLowerCase();
    return formatted.includes(q) || iso.includes(q);
  };

  const filteredAnnotations = annotations.filter(
    (item) =>
      !q ||
      matchesSearch(item.selectedText) ||
      matchesSearch(item.note) ||
      matchesSearch(item.pageTitle) ||
      matchesSearch(item.url) ||
      matchesSearch(item.color) ||
      matchesDate(item.createdAt),
  );

  const filteredNotes = notes.filter(
    (item) =>
      !q ||
      matchesSearch(item.content) ||
      matchesSearch(item.title) ||
      matchesSearch(item.url) ||
      matchesDate(item.createdAt),
  );

  const filteredSummaries = summaries.filter(
    (item) =>
      !q ||
      matchesSearch(item.content) ||
      matchesSearch(item.pageTitle) ||
      matchesSearch(item.url) ||
      matchesSearch(item.mode) ||
      matchesDate(item.createdAt),
  );

  // Group filtered content by domain / website
  const groupMap: Record<string, WebsiteGroup> = {};

  const ensureGroup = (domain: string, url?: string): WebsiteGroup => {
    if (!groupMap[domain]) {
      groupMap[domain] = {
        domain,
        sampleUrl: url,
        pageTitles: [],
        annotations: [],
        notes: [],
        summaries: [],
        latestTimestamp: 0,
      };
    }
    return groupMap[domain];
  };

  // 1. Group Annotations (unfiltered so typing in search only updates dropdown)
  if (activeTab === "all" || activeTab === "highlights") {
    annotations.forEach((item) => {
      const domain = extractDomain(item.url) || "Unknown Site";
      const group = ensureGroup(domain, item.url);
      if (item.pageTitle && !group.pageTitles.includes(item.pageTitle)) {
        group.pageTitles.push(item.pageTitle);
      }
      group.annotations.push(item);
      if (item.createdAt > group.latestTimestamp) {
        group.latestTimestamp = item.createdAt;
      }
    });
  }

  // 2. Group Notes
  if (activeTab === "all" || activeTab === "notes") {
    notes.forEach((item) => {
      const domain = item.url ? extractDomain(item.url) : "General Notes";
      const group = ensureGroup(domain, item.url);
      if (item.pageTitle && !group.pageTitles.includes(item.pageTitle)) {
        group.pageTitles.push(item.pageTitle);
      }
      group.notes.push(item);
      if (item.createdAt > group.latestTimestamp) {
        group.latestTimestamp = item.createdAt;
      }
    });
  }

  // 3. Group Summaries
  if (activeTab === "all" || activeTab === "summaries") {
    summaries.forEach((item) => {
      const domain = item.url ? extractDomain(item.url) : "Unknown Site";
      const group = ensureGroup(domain, item.url);
      if (item.pageTitle && !group.pageTitles.includes(item.pageTitle)) {
        group.pageTitles.push(item.pageTitle);
      }
      group.summaries.push(item);
      if (item.createdAt > group.latestTimestamp) {
        group.latestTimestamp = item.createdAt;
      }
    });
  }

  // Sort website groups by most recent activity timestamp
  const websiteGroups = Object.values(groupMap).sort(
    (a, b) => b.latestTimestamp - a.latestTimestamp,
  );

  const totalResultsCount =
    filteredAnnotations.length + filteredNotes.length + filteredSummaries.length;

  // Per-site stats across all saved items (for Profile tab)
  const siteStatsMap: Record<
    string,
    {
      domain: string;
      title?: string;
      titles: string[];
      routes: string[];
      highlights: number;
      notes: number;
      summaries: number;
      total: number;
      lastActive: number;
    }
  > = {};

  const touchSite = (domain: string, timestamp: number, title?: string, url?: string) => {
    if (!siteStatsMap[domain]) {
      siteStatsMap[domain] = {
        domain,
        title,
        titles: [],
        routes: [],
        highlights: 0,
        notes: 0,
        summaries: 0,
        total: 0,
        lastActive: timestamp,
      };
    }
    if (!siteStatsMap[domain].title && title) {
      siteStatsMap[domain].title = title;
    }
    if (title && !siteStatsMap[domain].titles.includes(title)) {
      siteStatsMap[domain].titles.push(title);
    }
    if (url) {
      const route = extractRoute(url) || "/";
      if (!siteStatsMap[domain].routes.includes(route)) {
        siteStatsMap[domain].routes.push(route);
      }
    }
    if (timestamp > siteStatsMap[domain].lastActive) {
      siteStatsMap[domain].lastActive = timestamp;
    }
  };

  annotations.forEach((a) => {
    const d = extractDomain(a.url) || "Unknown Site";
    touchSite(d, a.createdAt, a.pageTitle, a.url);
    siteStatsMap[d].highlights += 1;
    siteStatsMap[d].total += 1;
  });

  notes.forEach((n) => {
    const d = n.url ? extractDomain(n.url) : "General Notes";
    touchSite(d, n.createdAt, n.pageTitle, n.url);
    siteStatsMap[d].notes += 1;
    siteStatsMap[d].total += 1;
  });

  summaries.forEach((s) => {
    const d = s.url ? extractDomain(s.url) : "Unknown Site";
    touchSite(d, s.createdAt, s.pageTitle, s.url);
    siteStatsMap[d].summaries += 1;
    siteStatsMap[d].total += 1;
  });

  const allSiteStats = Object.values(siteStatsMap).sort(
    (a, b) => b.lastActive - a.lastActive,
  );

  // Daily activity over the last 7 days (for Line/Area chart)
  const dailyActivity = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    const start = d.getTime();
    const end = start + 86400000;
    const label = `${String(d.getDate()).padStart(2, "0")}/${String(
      d.getMonth() + 1,
    ).padStart(2, "0")}`;
    const count =
      annotations.filter((a) => a.createdAt >= start && a.createdAt < end).length +
      notes.filter((n) => n.createdAt >= start && n.createdAt < end).length +
      summaries.filter((s) => s.createdAt >= start && s.createdAt < end).length;
    return { label, count };
  });

  // Summary modes breakdown (for Doughnut chart)
  const summaryModeCounts = {
    quick: summaries.filter((s) => s.mode === "quick").length,
    detailed: summaries.filter((s) => s.mode === "detailed").length,
    study: summaries.filter((s) => s.mode === "study").length,
    simple: summaries.filter((s) => s.mode === "simple").length,
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-zinc-800 font-normal flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-zinc-200 bg-white/90 backdrop-blur sticky top-0 z-10 px-6 py-3.5">
        <div className="relative max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <img src="/icon.svg" alt="PageGist Logo" className="w-7 h-7 rounded-md object-cover" />
            <h1 className="text-xl font-normal tracking-tight text-zinc-950">
              PageGist
            </h1>
          </div>

          {/* Navigation Tabs (pinned center in navbar so search expansion doesn't shift it) */}
          <div
            ref={tabsContainerRef}
            className="relative md:absolute md:left-1/2 md:-translate-x-1/2 flex items-center gap-1.5 w-fit bg-zinc-50 border border-zinc-200/80 rounded-xl p-1"
          >
            {/* Sliding Active Tab Indicator */}
            {tabIndicator.width > 0 && (
              <div
                className="absolute top-1 bottom-1 rounded-lg bg-blue-100/80 border border-blue-400 transition-all duration-300 ease-out pointer-events-none"
                style={{
                  left: `${tabIndicator.left}px`,
                  width: `${tabIndicator.width}px`,
                }}
              />
            )}

            <button
              ref={(el) => {
                tabRefs.current.all = el;
              }}
              onClick={() => setActiveTab("all")}
              className={`relative z-10 px-3 py-1.5 rounded-lg text-xs font-normal transition-colors ${
                activeTab === "all"
                  ? "text-blue-800"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              All ({annotations.length + notes.length + summaries.length})
            </button>
            <button
              ref={(el) => {
                tabRefs.current.highlights = el;
              }}
              onClick={() => setActiveTab("highlights")}
              className={`relative z-10 px-3 py-1.5 rounded-lg text-xs font-normal transition-colors ${
                activeTab === "highlights"
                  ? "text-blue-800"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Highlights ({annotations.length})
            </button>
            <button
              ref={(el) => {
                tabRefs.current.notes = el;
              }}
              onClick={() => setActiveTab("notes")}
              className={`relative z-10 px-3 py-1.5 rounded-lg text-xs font-normal transition-colors ${
                activeTab === "notes"
                  ? "text-blue-800"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Notes ({notes.length})
            </button>
            <button
              ref={(el) => {
                tabRefs.current.summaries = el;
              }}
              onClick={() => setActiveTab("summaries")}
              className={`relative z-10 px-3 py-1.5 rounded-lg text-xs font-normal transition-colors ${
                activeTab === "summaries"
                  ? "text-blue-800"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Summaries ({summaries.length})
            </button>
          </div>

          {/* Expandable Search Bar + Dropdown + Profile Button */}
          <div className="relative flex items-center gap-2.5 shrink-0">
            <div
              className={`relative flex items-center overflow-hidden rounded-lg border transition-all duration-300 ease-out ${
                isSearchOpen || searchQuery
                  ? "w-64 lg:w-72 bg-zinc-50 border-zinc-300"
                  : "w-9 bg-zinc-50 border-zinc-200 hover:bg-zinc-100"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setIsSearchOpen(true);
                  setTimeout(() => searchInputRef.current?.focus(), 50);
                }}
                title="Search"
                aria-label="Search"
                className="p-2 text-zinc-500 hover:text-zinc-950 shrink-0 transition-colors focus:outline-none focus-visible:outline-none"
              >
                <Search className="w-4 h-4" />
              </button>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onBlur={() => {
                  if (!searchQuery.trim()) setIsSearchOpen(false);
                }}
                placeholder="Search text, notes, URLs..."
                className={`bg-transparent py-1.5 text-xs font-normal text-zinc-900 outline-none focus:outline-none focus-visible:outline-none transition-all duration-300 ${
                  isSearchOpen || searchQuery
                    ? "w-full pr-8 opacity-100"
                    : "w-0 pr-0 opacity-0 pointer-events-none"
                }`}
              />
              {(isSearchOpen || searchQuery) && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setSearchQuery("");
                    setIsSearchOpen(false);
                  }}
                  className="absolute right-2.5 text-zinc-400 hover:text-zinc-700"
                  title="Close search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Instant Search Results Dropdown */}
            {q && (
              <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 max-h-96 overflow-y-auto bg-white border border-zinc-200 rounded-xl shadow-xl z-50">
                <div className="px-3.5 py-2.5 bg-zinc-50/95 backdrop-blur border-b border-zinc-200 text-[11px] text-zinc-500 flex items-center justify-between sticky top-0 z-10">
                  <span>
                    {totalResultsCount} result{totalResultsCount !== 1 ? "s" : ""}
                  </span>
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setIsSearchOpen(false);
                    }}
                    className="text-blue-600 hover:text-blue-700"
                  >
                    Clear
                  </button>
                </div>

                {totalResultsCount === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-500">
                    No matching items found.
                  </div>
                ) : (
                  <div className="p-2.5 space-y-2">
                    {filteredAnnotations.slice(0, 6).map((item) => {
                      const domain = extractDomain(item.url) || "Unknown Site";
                      return (
                        <button
                          key={`sr-hl-${item.id}`}
                          onClick={() => jumpToItem("highlights", domain, item.id)}
                          className="w-full text-left px-3.5 py-3 rounded-lg border border-zinc-200/80 bg-zinc-50/40 hover:bg-blue-50/70 hover:border-blue-300 transition-colors block"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500 mb-1.5">
                            <span className="text-blue-700 font-medium">Highlight · {domain}</span>
                            <span>{formatDate(item.createdAt)}</span>
                          </div>
                          <p className="text-xs text-zinc-800 leading-relaxed line-clamp-2">
                            "{item.selectedText}"
                          </p>
                        </button>
                      );
                    })}
                    {filteredNotes.slice(0, 6).map((item) => {
                      const domain = item.url ? extractDomain(item.url) : "General Notes";
                      return (
                        <button
                          key={`sr-nt-${item.id}`}
                          onClick={() => jumpToItem("notes", domain, item.id)}
                          className="w-full text-left px-3.5 py-3 rounded-lg border border-zinc-200/80 bg-zinc-50/40 hover:bg-blue-50/70 hover:border-blue-300 transition-colors block"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500 mb-1.5">
                            <span className="text-blue-700 font-medium">Note · {domain}</span>
                            <span>{formatDate(item.createdAt)}</span>
                          </div>
                          <p className="text-xs text-zinc-800 leading-relaxed line-clamp-2">
                            {item.title ? `${item.title} — ` : ""}
                            {item.content}
                          </p>
                        </button>
                      );
                    })}
                    {filteredSummaries.slice(0, 6).map((item) => {
                      const domain = item.url ? extractDomain(item.url) : "Unknown Site";
                      return (
                        <button
                          key={`sr-sm-${item.id}`}
                          onClick={() => jumpToItem("summaries", domain, item.id)}
                          className="w-full text-left px-3.5 py-3 rounded-lg border border-zinc-200/80 bg-zinc-50/40 hover:bg-blue-50/70 hover:border-blue-300 transition-colors block"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500 mb-1.5">
                            <span className="text-blue-700 font-medium">
                              {item.mode.charAt(0).toUpperCase() + item.mode.slice(1)} Summary · {domain}
                            </span>
                            <span>{formatDate(item.createdAt)}</span>
                          </div>
                          <p className="text-xs text-zinc-800 leading-relaxed line-clamp-2">
                            {item.pageTitle || item.content}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            <button
              onClick={handleSyncToBackend}
              disabled={syncState === "syncing"}
              title="Sync local highlights, notes, and summaries to PostgreSQL backend"
              className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs transition-colors ${
                syncState === "success"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                  : syncState === "error"
                    ? "bg-red-50 text-red-700 border-red-300"
                    : "bg-zinc-50 text-zinc-600 border-zinc-200 hover:text-zinc-950 hover:bg-zinc-100"
              }`}
            >
              {syncState === "syncing" ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : syncState === "success" ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <UploadCloud className="w-3.5 h-3.5" />
              )}
              <span>{syncLabel}</span>
            </button>
            <button
              onClick={() => {
                setSearchQuery("");
                setActiveTab("profile");
              }}
              title="Profile"
              aria-label="Profile"
              className={`p-2 rounded-lg border transition-colors ${
                activeTab === "profile"
                  ? "bg-blue-100/80 text-blue-800 border-blue-400"
                  : "bg-zinc-50 text-zinc-600 border-zinc-200 hover:text-zinc-950 hover:bg-zinc-100"
              }`}
            >
              <User className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-6xl mx-auto w-full flex-1 p-8">
        {/* Profile Overview Tab */}
        {activeTab === "profile" && (
          <div className="space-y-6">
            {/* Top Summary Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 border-l-4 border-l-blue-800 rounded-xl px-5 py-4 shadow-sm flex flex-col justify-between">
                <p className="text-4xl font-semibold tabular-nums tracking-tight text-zinc-950">
                  {allSiteStats.length}
                </p>
                <p className="text-xs text-zinc-500 mt-1.5">Total Sites</p>
              </div>
              <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 border-l-4 border-l-blue-600 rounded-xl px-5 py-4 shadow-sm flex flex-col justify-between">
                <p className="text-4xl font-semibold tabular-nums tracking-tight text-zinc-950">
                  {annotations.length}
                </p>
                <p className="text-xs text-zinc-500 mt-1.5">Highlights</p>
              </div>
              <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 border-l-4 border-l-blue-500 rounded-xl px-5 py-4 shadow-sm flex flex-col justify-between">
                <p className="text-4xl font-semibold tabular-nums tracking-tight text-zinc-950">
                  {notes.length}
                </p>
                <p className="text-xs text-zinc-500 mt-1.5">Notes</p>
              </div>
              <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 border-l-4 border-l-blue-400 rounded-xl px-5 py-4 shadow-sm flex flex-col justify-between">
                <p className="text-4xl font-semibold tabular-nums tracking-tight text-zinc-950">
                  {summaries.length}
                </p>
                <p className="text-xs text-zinc-500 mt-1.5">AI Summaries</p>
              </div>
            </div>

            {/* Charts */}
            {(annotations.length > 0 || notes.length > 0 || summaries.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-xl p-5 shadow-sm flex flex-col">
                  <h3 className="text-sm text-zinc-950 mb-4">Items by Type</h3>
                  <div className="flex-1 flex items-center justify-center max-h-64">
                    <Doughnut
                      data={{
                        labels: ["Highlights", "Notes", "AI Summaries"],
                        datasets: [
                          {
                            data: [
                              annotations.length,
                              notes.length,
                              summaries.length,
                            ],
                            backgroundColor: ["#1e40af", "#2563eb", "#60a5fa"],
                            borderColor: "#ffffff",
                            borderWidth: 2,
                          },
                        ],
                      }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        cutout: "65%",
                        onClick: (_event, elements) => {
                          if (!elements.length) return;
                          const idx = elements[0].index;
                          const tabMap: TabType[] = [
                            "highlights",
                            "notes",
                            "summaries",
                          ];
                          if (tabMap[idx]) {
                            setSearchQuery("");
                            setActiveTab(tabMap[idx]);
                          }
                        },
                        plugins: {
                          legend: {
                            position: "bottom",
                            labels: {
                              color: "#52525b",
                              boxWidth: 10,
                              padding: 14,
                              font: { size: 11 },
                            },
                          },
                        },
                      }}
                    />
                  </div>
                </div>

                <div className="lg:col-span-2 bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-xl p-5 shadow-sm flex flex-col">
                  <h3 className="text-sm text-zinc-950 mb-4">
                    Activity by Site (Top {Math.min(allSiteStats.length, 8)})
                  </h3>
                  <div className="flex-1 min-h-[240px]">
                    <Bar
                      data={{
                        labels: allSiteStats.slice(0, 8).map((s) =>
                          s.domain.length > 22
                            ? s.domain.slice(0, 20) + "…"
                            : s.domain,
                        ),
                        datasets: [
                          {
                            label: "Highlights",
                            data: allSiteStats
                              .slice(0, 8)
                              .map((s) => s.highlights),
                            backgroundColor: "#1e40af",
                            borderRadius: 4,
                          },
                          {
                            label: "Notes",
                            data: allSiteStats.slice(0, 8).map((s) => s.notes),
                            backgroundColor: "#2563eb",
                            borderRadius: 4,
                          },
                          {
                            label: "Summaries",
                            data: allSiteStats
                              .slice(0, 8)
                              .map((s) => s.summaries),
                            backgroundColor: "#60a5fa",
                            borderRadius: 4,
                          },
                        ],
                      }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        onClick: (_event, elements) => {
                          if (!elements.length) return;
                          const { index, datasetIndex } = elements[0];
                          const site = allSiteStats[index];
                          if (!site) return;
                          const tabMap: TabType[] = [
                            "highlights",
                            "notes",
                            "summaries",
                          ];
                          setSearchQuery(site.domain);
                          setActiveTab(tabMap[datasetIndex] || "all");
                        },
                        scales: {
                          x: {
                            stacked: true,
                            grid: { display: false },
                            ticks: { color: "#52525b", font: { size: 11 } },
                          },
                          y: {
                            stacked: true,
                            beginAtZero: true,
                            ticks: {
                              stepSize: 1,
                              color: "#71717a",
                              font: { size: 11 },
                            },
                            grid: { color: "#e4e4e7" },
                          },
                        },
                        plugins: {
                          legend: {
                            position: "bottom",
                            labels: {
                              color: "#52525b",
                              boxWidth: 10,
                              padding: 14,
                              font: { size: 11 },
                            },
                          },
                        },
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Activity Over Time (Last 7 Days) + Summary Modes */}
            {(annotations.length > 0 || notes.length > 0 || summaries.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-xl p-5 shadow-sm flex flex-col">
                  <h3 className="text-sm text-zinc-950 mb-4">
                    Activity Over Time (Last 7 Days)
                  </h3>
                  <div className="flex-1 min-h-[220px]">
                    <Line
                      data={{
                        labels: dailyActivity.map((d) => d.label),
                        datasets: [
                          {
                            label: "Saved Items",
                            data: dailyActivity.map((d) => d.count),
                            borderColor: "#2563eb",
                            backgroundColor: "rgba(37, 99, 235, 0.12)",
                            fill: true,
                            tension: 0.35,
                            pointRadius: 3,
                            pointBackgroundColor: "#2563eb",
                          },
                        ],
                      }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: {
                          x: {
                            grid: { display: false },
                            ticks: { color: "#52525b", font: { size: 11 } },
                          },
                          y: {
                            beginAtZero: true,
                            ticks: {
                              stepSize: 1,
                              color: "#71717a",
                              font: { size: 11 },
                            },
                            grid: { color: "#e4e4e7" },
                          },
                        },
                        plugins: {
                          legend: { display: false },
                        },
                      }}
                    />
                  </div>
                </div>

                <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-xl p-5 shadow-sm flex flex-col">
                  <h3 className="text-sm text-zinc-950 mb-4">
                    Summary Modes Used
                  </h3>
                  {summaries.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center text-xs text-zinc-500">
                      No summaries yet
                    </div>
                  ) : (
                    <div className="flex-1 min-h-[220px]">
                      <Bar
                        data={{
                          labels: ["Quick", "Detailed", "Study", "Simple"],
                          datasets: [
                            {
                              label: "Summaries",
                              data: [
                                summaryModeCounts.quick,
                                summaryModeCounts.detailed,
                                summaryModeCounts.study,
                                summaryModeCounts.simple,
                              ],
                              backgroundColor: [
                                "#1e40af",
                                "#2563eb",
                                "#3b82f6",
                                "#93c5fd",
                              ],
                              borderRadius: 6,
                            },
                          ],
                        }}
                        options={{
                          indexAxis: "y" as const,
                          responsive: true,
                          maintainAspectRatio: false,
                          onClick: (_event, elements) => {
                            if (!elements.length) return;
                            const modes = [
                              "quick",
                              "detailed",
                              "study",
                              "simple",
                            ];
                            const mode = modes[elements[0].index];
                            if (mode) {
                              setSearchQuery(mode);
                              setActiveTab("summaries");
                            }
                          },
                          scales: {
                            x: {
                              beginAtZero: true,
                              ticks: {
                                stepSize: 1,
                                color: "#71717a",
                                font: { size: 11 },
                              },
                              grid: { color: "#e4e4e7" },
                            },
                            y: {
                              grid: { display: false },
                              ticks: { color: "#52525b", font: { size: 11 } },
                            },
                          },
                          plugins: {
                            legend: { display: false },
                          },
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Per-Site Breakdown Table */}
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-xl overflow-hidden shadow-sm">
              <div className="px-5 py-4 border-b border-zinc-200/80 flex items-center justify-between">
                <h2 className="text-sm text-zinc-950">Sites Breakdown</h2>
                <span className="text-xs text-zinc-500">
                  {allSiteStats.length} site{allSiteStats.length !== 1 ? "s" : ""}
                </span>
              </div>

              {allSiteStats.length === 0 ? (
                <div className="p-10 text-center text-xs text-zinc-500">
                  No sites saved yet. Highlight text, add notes, or summarize a page to see your stats here.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-zinc-200/80 text-zinc-500 bg-zinc-50/60">
                        <th className="px-5 py-3 font-normal">Site</th>
                        <th className="px-4 py-3 font-normal text-right">Highlights</th>
                        <th className="px-4 py-3 font-normal text-right">Notes</th>
                        <th className="px-4 py-3 font-normal text-right">Summaries</th>
                        <th className="px-4 py-3 font-normal text-right">Total</th>
                        <th className="px-5 py-3 font-normal text-right">Last Saved</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allSiteStats.map((site) => (
                        <tr
                          key={site.domain}
                          onClick={() => {
                            setSearchQuery(site.domain);
                            setActiveTab("all");
                          }}
                          className="border-b border-zinc-200/60 last:border-b-0 hover:bg-blue-50/50 cursor-pointer transition-colors"
                          title={`View items from ${site.domain}`}
                        >
                          <td className="px-5 py-3.5">
                            <p className="text-zinc-950 truncate max-w-xs">{site.domain}</p>
                            {site.routes.length > 1 ? (
                              <p
                                className="text-[11px] text-zinc-500 truncate max-w-xs mt-0.5"
                                title={
                                  site.titles.length > 0
                                    ? site.titles.join("\n")
                                    : site.routes.join("\n")
                                }
                              >
                                {site.routes.length} pages
                                {site.titles.length > 0
                                  ? ` · ${site.titles.slice(0, 2).join(", ")}${
                                      site.titles.length > 2
                                        ? ` +${site.titles.length - 2} more`
                                        : ""
                                    }`
                                  : ""}
                              </p>
                            ) : (
                              site.title && (
                                <p className="text-[11px] text-zinc-500 truncate max-w-xs mt-0.5">
                                  {site.title}
                                </p>
                              )
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right text-zinc-700">{site.highlights}</td>
                          <td className="px-4 py-3.5 text-right text-zinc-700">{site.notes}</td>
                          <td className="px-4 py-3.5 text-right text-zinc-700">{site.summaries}</td>
                          <td className="px-4 py-3.5 text-right text-blue-700">{site.total}</td>
                          <td className="px-5 py-3.5 text-right text-zinc-500">
                            {formatDate(site.lastActive)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Empty State */}
        {activeTab !== "profile" && websiteGroups.length === 0 && (
          <div className="text-center py-20 border border-dashed border-zinc-300/80 rounded-xl bg-white/75 backdrop-blur-sm">
            <img src="/icon.svg" alt="PageGist Logo Empty State" className="w-16 h-16 opacity-60 mx-auto mb-3 rounded-md object-cover" />
            <h2 className="text-lg font-normal text-zinc-950 mb-1">
              {searchQuery
                ? "No matching results found"
                : activeTab === "summaries"
                  ? "No saved AI summaries yet"
                  : "No saved annotations yet"}
            </h2>
            <p className="text-xs text-zinc-500 font-normal">
              {searchQuery
                ? "Try searching for a different keyword, date, title, note, or website domain."
                : activeTab === "summaries"
                  ? "Open the PageGist popup on any webpage and click Summarize Page to generate your first summary."
                  : "Start highlighting text, saving notes, or generating summaries across web pages to populate your knowledge layer."}
            </p>
          </div>
        )}

        {/* Website Grouped Sections */}
        {activeTab !== "profile" && websiteGroups.map((group, index) => {
            const totalGroupItems =
              group.annotations.length + group.notes.length + group.summaries.length;
            const isExpanded = !!expandedGroups[group.domain];

            // Limit items to 3 when not expanded (if group has > 3 items)
            let displayedAnnotations = group.annotations;
            let displayedNotes = group.notes;
            let displayedSummaries = group.summaries;

            if (!isExpanded && totalGroupItems > 3) {
              displayedAnnotations = group.annotations.slice(0, 3);
              const afterAnnotations = Math.max(0, 3 - displayedAnnotations.length);
              displayedNotes = group.notes.slice(0, afterAnnotations);
              const afterNotes = Math.max(0, afterAnnotations - displayedNotes.length);
              displayedSummaries = group.summaries.slice(0, afterNotes);
            }

            return (
              <div
                key={group.domain}
                className={`flex flex-col md:flex-row gap-8 font-normal ${
                  index > 0 ? "border-t border-blue-400/70 pt-10 mt-10" : ""
                }`}
              >
                {/* Sticky Side Website Info */}
                <aside className="md:w-72 shrink-0">
                  <div className="md:sticky md:top-20 bg-white/80 backdrop-blur-sm border border-zinc-200/80 rounded-xl p-4 flex flex-col shadow-sm">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 w-full">
                        <h2
                          className="text-lg font-normal text-zinc-950 tracking-tight truncate min-w-0"
                          title={group.domain}
                        >
                          {group.domain}
                        </h2>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-xs text-zinc-500 font-normal whitespace-nowrap">
                            {totalGroupItems} item{totalGroupItems !== 1 ? "s" : ""}
                          </span>
                          <ChevronRight className="w-4 h-4 text-blue-700 shrink-0" />
                        </div>
                      </div>
                      {group.pageTitles.length > 0 && (
                        <div className="bg-[#f4f7fb] border border-blue-200/70 rounded-lg p-3 mt-3 space-y-1.5">
                          {group.pageTitles.map((title) => (
                            <p
                              key={title}
                              className="text-xs text-zinc-500 font-normal truncate"
                              title={title}
                            >
                              · {title}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Icon-only Quick Actions Footer */}
                    <div className="pt-3 mt-3 border-t border-zinc-200/80 flex items-center justify-center gap-3">
                      <button
                        onClick={() => handleDownloadSiteMarkdown(group)}
                        disabled={downloadingSummaryId !== null}
                        title={
                          downloadingSummaryId === `site:${group.domain}`
                            ? "Preparing .zip export..."
                            : downloadingSummaryId !== null
                              ? "Another export is already in progress"
                              : group.summaries.length > 0
                                ? "Export site (.md + .mp3s as .zip)"
                                : "Export as Markdown"
                        }
                        className="p-2 rounded-lg text-zinc-500 hover:text-blue-700 hover:bg-blue-50/80 border border-transparent hover:border-blue-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {downloadingSummaryId === `site:${group.domain}` ? (
                          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                        ) : (
                          <Download className="w-4 h-4" />
                        )}
                      </button>

                      <button
                        onClick={() => handleCopySiteMarkdown(group)}
                        title={
                          copiedDomain === group.domain
                            ? "Copied Markdown!"
                            : "Copy as Markdown"
                        }
                        className="p-2 rounded-lg text-zinc-500 hover:text-blue-700 hover:bg-blue-50/80 border border-transparent hover:border-blue-200 transition-colors"
                      >
                        {copiedDomain === group.domain ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>

                      {group.sampleUrl && (
                        <a
                          href={(() => {
                            try {
                              return new URL(group.sampleUrl).origin;
                            } catch {
                              return `https://${group.domain}`;
                            }
                          })()}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Visit Site"
                          className="p-2 rounded-lg text-zinc-500 hover:text-blue-700 hover:bg-blue-50/80 border border-transparent hover:border-blue-200 transition-colors"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </aside>

                {/* Right Column: Website Content grouped by Route */}
                <div className="flex-1 min-w-0 space-y-6">
                {(() => {
                  const routeMap: Record<
                    string,
                    {
                      route: string;
                      annotations: Annotation[];
                      notes: Note[];
                      summaries: Summary[];
                      latestTimestamp: number;
                    }
                  > = {};

                  const getRouteKey = (url?: string) => {
                    if (!url) return "General";
                    const r = extractRoute(url);
                    return r || "/";
                  };

                  const ensureRoute = (route: string) => {
                    if (!routeMap[route]) {
                      routeMap[route] = {
                        route,
                        annotations: [],
                        notes: [],
                        summaries: [],
                        latestTimestamp: 0,
                      };
                    }
                    return routeMap[route];
                  };

                  displayedAnnotations.forEach((item) => {
                    const rg = ensureRoute(getRouteKey(item.url));
                    rg.annotations.push(item);
                    if (item.createdAt > rg.latestTimestamp) {
                      rg.latestTimestamp = item.createdAt;
                    }
                  });

                  displayedNotes.forEach((item) => {
                    const rg = ensureRoute(getRouteKey(item.url));
                    rg.notes.push(item);
                    if (item.createdAt > rg.latestTimestamp) {
                      rg.latestTimestamp = item.createdAt;
                    }
                  });

                  displayedSummaries.forEach((item) => {
                    const rg = ensureRoute(getRouteKey(item.url));
                    rg.summaries.push(item);
                    if (item.createdAt > rg.latestTimestamp) {
                      rg.latestTimestamp = item.createdAt;
                    }
                  });

                  const routeGroups = Object.values(routeMap).sort(
                    (a, b) => b.latestTimestamp - a.latestTimestamp,
                  );

                  return routeGroups.map((rg) => {
                    const totalRouteCount =
                      group.annotations.filter((i) => getRouteKey(i.url) === rg.route).length +
                      group.notes.filter((i) => getRouteKey(i.url) === rg.route).length +
                      group.summaries.filter((i) => getRouteKey(i.url) === rg.route).length;

                    const sampleItemUrl =
                      rg.annotations[0]?.url ||
                      rg.notes[0]?.url ||
                      rg.summaries[0]?.url ||
                      group.sampleUrl;
                    const cleanRouteUrl = sampleItemUrl
                      ? sampleItemUrl.split("#")[0]
                      : `https://${group.domain}${rg.route}`;

                    return (
                      <div
                        key={rg.route}
                        className="bg-white/60 backdrop-blur-sm border border-blue-200/70 rounded-xl p-4 space-y-4 shadow-sm"
                      >
                        {/* Route Header (hidden for root "/" or "General") */}
                        {rg.route !== "/" && rg.route !== "General" && (
                          <div className="flex items-center justify-between gap-3 pb-3 border-b border-blue-200/80">
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <a
                                href={cleanRouteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm font-medium text-blue-700 hover:text-blue-800 hover:underline flex items-center gap-1.5 min-w-0"
                                title={`Open ${cleanRouteUrl}`}
                              >
                                <span className="truncate">{rg.route}</span>
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                              </a>
                              <span className="text-xs text-zinc-500 shrink-0 whitespace-nowrap">
                                · {totalRouteCount} item{totalRouteCount !== 1 ? "s" : ""}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() =>
                                  handleDownloadRouteMarkdown(
                                    group.domain,
                                    rg.route,
                                    {
                                      annotations: group.annotations.filter(
                                        (i) => getRouteKey(i.url) === rg.route,
                                      ),
                                      notes: group.notes.filter(
                                        (i) => getRouteKey(i.url) === rg.route,
                                      ),
                                      summaries: group.summaries.filter(
                                        (i) => getRouteKey(i.url) === rg.route,
                                      ),
                                    },
                                  )
                                }
                                disabled={downloadingSummaryId !== null}
                                title={
                                  downloadingSummaryId === `route:${group.domain}${rg.route}`
                                    ? "Preparing .zip export..."
                                    : downloadingSummaryId !== null
                                      ? "Another export is already in progress"
                                      : "Export route"
                                }
                                className="p-1.5 rounded-md text-zinc-500 hover:text-blue-700 hover:bg-blue-100/70 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                              >
                                {downloadingSummaryId === `route:${group.domain}${rg.route}` ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                                ) : (
                                  <Download className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                onClick={() =>
                                  handleCopyRouteMarkdown(
                                    group.domain,
                                    rg.route,
                                    {
                                      annotations: group.annotations.filter(
                                        (i) => getRouteKey(i.url) === rg.route,
                                      ),
                                      notes: group.notes.filter(
                                        (i) => getRouteKey(i.url) === rg.route,
                                      ),
                                      summaries: group.summaries.filter(
                                        (i) => getRouteKey(i.url) === rg.route,
                                      ),
                                    },
                                  )
                                }
                                title={
                                  copiedRoute === `${group.domain}${rg.route}`
                                    ? "Copied Markdown!"
                                    : "Copy route as Markdown"
                                }
                                className="p-1.5 rounded-md text-zinc-500 hover:text-blue-700 hover:bg-blue-100/70 transition-colors"
                              >
                                {copiedRoute === `${group.domain}${rg.route}` ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        )}

                {/* Highlights Sub-list */}
                {rg.annotations.length > 0 && (
                  <div className="space-y-3">
                    {activeTab === "all" && (
                      <h3 className="text-xs font-medium text-zinc-500 mb-2">
                        Highlights ({rg.annotations.length})
                      </h3>
                    )}
                    {rg.annotations.map((item) => {
                      const colorStyle =
                        COLOR_STYLES[item.color] || COLOR_STYLES.yellow;
                      return (
                        <div
                          key={item.id}
                          id={`item-${item.id}`}
                          className={`bg-zinc-50/80 border border-zinc-200 rounded-lg p-4 transition-all ${colorStyle.hoverBorder} ${
                            highlightedItemId === item.id ? "ring-2 ring-blue-500 bg-blue-50/40" : ""
                          } font-normal`}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-2 flex-1">
                              <p
                                className={`text-sm text-zinc-800 ${colorStyle.bg} border-l-2 ${colorStyle.border} pl-3 py-1.5 font-normal`}
                              >
                                "{item.selectedText}"
                              </p>
                              {item.note && (
                                <p className="text-xs text-zinc-600 font-normal pl-3">
                                  Note: {item.note}
                                </p>
                              )}
                              <div className="flex items-center gap-3 text-[11px] text-zinc-500 pt-1 font-normal flex-wrap">
                                <span className="flex items-center gap-1.5 capitalize">
                                  <span
                                    className={`w-2 h-2 rounded-full ${colorStyle.badgeBg}`}
                                  />
                                  {item.color || "yellow"}
                                </span>
                                {extractRoute(item.url) && (
                                  <>
                                    <span>•</span>
                                    <span className="truncate max-w-md" title={item.url}>
                                      {extractRoute(item.url)}
                                    </span>
                                  </>
                                )}
                                <span>•</span>
                                <span>{formatDate(item.createdAt)}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <a
                                href={`${item.url}#wm_hl=${item.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 text-zinc-400 hover:text-blue-600 transition-colors"
                                title="Jump to source page"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                              <button
                                onClick={() => handleDeleteAnnotation(item.id)}
                                className="p-1.5 text-zinc-400 hover:text-red-500 transition-colors"
                                title="Delete highlight"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Standalone Notes Sub-list */}
                {rg.notes.length > 0 && (
                  <div className="space-y-3">
                    {activeTab === "all" && (
                      <h3 className="text-xs font-medium text-zinc-500 mb-2">
                        Notes ({rg.notes.length})
                      </h3>
                    )}
                    {rg.notes.map((item) => (
                      <div
                        key={item.id}
                        id={`item-${item.id}`}
                        className={`bg-zinc-50/80 border border-zinc-200 rounded-lg p-4 transition-all hover:border-blue-400 ${
                          highlightedItemId === item.id ? "ring-2 ring-blue-500 bg-blue-50/40" : ""
                        } font-normal`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-1 flex-1">
                            {item.title && (
                              <h4 className="text-sm font-normal text-zinc-950">
                                {item.title}
                              </h4>
                            )}
                            <p className="text-xs text-zinc-700 font-normal">
                              {item.content}
                            </p>
                            <div className="flex items-center gap-3 text-[11px] text-zinc-500 pt-2 font-normal flex-wrap">
                              {extractRoute(item.url) && (
                                <>
                                  <span className="truncate max-w-md" title={item.url}>
                                    {extractRoute(item.url)}
                                  </span>
                                  <span>•</span>
                                </>
                              )}
                              <span>{formatDate(item.createdAt)}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {item.url && (
                              <a
                                href={`${item.url}#wm_hl=${item.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 text-zinc-400 hover:text-blue-600 transition-colors"
                                title="Jump to source page"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            )}
                            <button
                              onClick={() => handleDeleteNote(item.id)}
                              className="p-1.5 text-zinc-400 hover:text-red-500 transition-colors"
                              title="Delete note"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* AI Summaries Sub-list */}
                {rg.summaries.length > 0 && (
                  <div className="space-y-3">
                    {activeTab === "all" && (
                      <h3 className="text-xs font-medium text-zinc-500 mb-2">
                        AI Summaries ({rg.summaries.length})
                      </h3>
                    )}
                    {rg.summaries.map((item) => {
                      const isSummaryExpanded = !!expandedSummaries[item.id];
                      const isLongSummary = item.content.length > 500;
                      const isVeryLongSummary =
                        item.content.length > 1000 || item.content.split("\n").length > 14;
                      return (
                        <div
                          key={item.id}
                          id={`item-${item.id}`}
                          className={`bg-zinc-50/80 border border-zinc-200 rounded-lg p-4 transition-all hover:border-blue-400 ${
                            highlightedItemId === item.id ? "ring-2 ring-blue-500 bg-blue-50/40" : ""
                          } font-normal`}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-2 flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[11px] uppercase tracking-wider text-zinc-500">
                                  {item.mode} summary
                                </span>
                                {item.pageTitle && (
                                  <h4 className="text-sm text-zinc-950 truncate">
                                    · {item.pageTitle}
                                  </h4>
                                )}
                              </div>

                              <div
                                className={
                                  !isSummaryExpanded && isLongSummary
                                    ? "max-h-56 overflow-hidden relative"
                                    : ""
                                }
                              >
                                <MarkdownRenderer content={item.content} />
                                {!isSummaryExpanded && isLongSummary && (
                                  <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-zinc-50 to-transparent pointer-events-none" />
                                )}
                              </div>

                              {(isLongSummary || isVeryLongSummary) && (
                                <div className="flex items-center gap-4 pt-0.5 flex-wrap">
                                  {isLongSummary && (
                                    <button
                                      onClick={() => toggleSummaryExpanded(item.id)}
                                      className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1"
                                    >
                                      {isSummaryExpanded ? (
                                        <>
                                          <span>Show Less</span>
                                          <ChevronUp className="w-3.5 h-3.5" />
                                        </>
                                      ) : (
                                        <>
                                          <span>Read Full Summary</span>
                                          <ChevronDown className="w-3.5 h-3.5" />
                                        </>
                                      )}
                                    </button>
                                  )}

                                  {isVeryLongSummary && (
                                    <button
                                      onClick={() => openFullScreenSummary(item)}
                                      className="text-xs text-zinc-600 hover:text-zinc-950 flex items-center gap-1 transition-colors"
                                      title="View summary in full screen"
                                    >
                                      <Maximize2 className="w-3.5 h-3.5" />
                                      <span>Full Screen</span>
                                    </button>
                                  )}
                                </div>
                              )}

                              <div className="flex items-center gap-3 text-[11px] text-zinc-500 pt-1 font-normal flex-wrap">
                                {extractRoute(item.url) && (
                                  <>
                                    <span
                                      className="truncate max-w-md"
                                      title={item.url}
                                    >
                                      {extractRoute(item.url)}
                                    </span>
                                    <span>•</span>
                                  </>
                                )}
                                <span>{formatDate(item.createdAt)}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                onClick={() => handleToggleSummarySpeech(item)}
                                className={`p-1.5 transition-colors rounded ${
                                  playingSummaryId === item.id && speechState !== "idle"
                                    ? "text-blue-600 bg-blue-50"
                                    : "text-zinc-400 hover:text-blue-600"
                                }`}
                                title={
                                  playingSummaryId === item.id && speechState === "playing"
                                    ? "Pause audio"
                                    : playingSummaryId === item.id && speechState === "paused"
                                      ? "Resume audio"
                                      : "Listen to summary"
                                }
                              >
                                {playingSummaryId === item.id && speechState === "playing" ? (
                                  <Pause className="w-4 h-4" />
                                ) : playingSummaryId === item.id && speechState === "paused" ? (
                                  <Play className="w-4 h-4" />
                                ) : (
                                  <Volume2 className="w-4 h-4" />
                                )}
                              </button>
                              {playingSummaryId === item.id && speechState !== "idle" && (
                                <>
                                  <button
                                    onClick={handleCycleSpeechRate}
                                    className="px-1.5 py-0.5 text-[10px] font-medium bg-blue-50 border border-blue-200 rounded text-blue-700 hover:bg-blue-100"
                                    title="Change playback speed"
                                  >
                                    {speechRate}x
                                  </button>
                                  <button
                                    onClick={handleStopSpeech}
                                    className="p-1.5 text-zinc-400 hover:text-red-500 transition-colors"
                                    title="Stop audio"
                                  >
                                    <Square className="w-3.5 h-3.5 fill-current" />
                                  </button>
                                </>
                              )}
                              {item.url && (
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1.5 text-zinc-400 hover:text-blue-600 transition-colors"
                                  title="Jump to source page"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                              )}
                              <button
                                onClick={() => handleDeleteSummary(item.id)}
                                className="p-1.5 text-zinc-400 hover:text-red-500 transition-colors"
                                title="Delete summary"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                      </div>
                    );
                  });
                })()}

                {/* Show More / Show Less Toggle Button */}
                {totalGroupItems > 3 && (
                  <div className="pt-4 border-t border-zinc-200 mt-4 flex justify-center">
                    <button
                      onClick={() => toggleGroupExpanded(group.domain)}
                      className="flex items-center gap-1.5 text-xs text-blue-700 hover:text-blue-800 font-normal py-1.5 px-4 rounded-md bg-white border border-zinc-300 hover:bg-blue-50 hover:border-blue-400 transition-colors shadow-sm"
                    >
                      {isExpanded ? (
                        <>
                          <span>Show Less</span>
                          <ChevronUp className="w-3.5 h-3.5" />
                        </>
                      ) : (
                        <>
                          <span>
                            Show More ({totalGroupItems - 3} more item
                            {totalGroupItems - 3 !== 1 ? "s" : ""})
                          </span>
                          <ChevronDown className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                )}
                </div>
              </div>
            );
          })}

      </main>

      {/* Full-Screen Summary Reader */}
      {fullScreenSummary && (
        <>
          <div
            className={`fixed inset-0 z-40 bg-zinc-950/20 backdrop-blur-sm transition-opacity duration-300 ease-out ${
              isFullScreenVisible ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          />
          <div
            style={{
              top: isFullScreenVisible || !fullScreenOriginRect ? "0px" : `${fullScreenOriginRect.top}px`,
              left: isFullScreenVisible || !fullScreenOriginRect ? "0px" : `${fullScreenOriginRect.left}px`,
              width: isFullScreenVisible || !fullScreenOriginRect ? "100%" : `${fullScreenOriginRect.width}px`,
              height: isFullScreenVisible || !fullScreenOriginRect ? "100%" : `${fullScreenOriginRect.height}px`,
              borderRadius: isFullScreenVisible ? "0px" : "0.5rem",
              opacity: isFullScreenVisible ? 1 : 0,
              transition: isFullScreenVisible
                ? "top 320ms cubic-bezier(0.22, 1, 0.36, 1), left 320ms cubic-bezier(0.22, 1, 0.36, 1), width 320ms cubic-bezier(0.22, 1, 0.36, 1), height 320ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out"
                : "top 300ms cubic-bezier(0.22, 1, 0.36, 1), left 300ms cubic-bezier(0.22, 1, 0.36, 1), width 300ms cubic-bezier(0.22, 1, 0.36, 1), height 300ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 300ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-in 100ms",
            }}
            className={`fixed z-50 bg-[#f4f7fb] overflow-hidden shadow-2xl border border-zinc-200/80 ${
              isFullScreenVisible ? "" : "pointer-events-none"
            }`}
          >
            <header
              className={`absolute top-0 inset-x-0 z-10 bg-white/90 backdrop-blur-md border-b border-zinc-200 px-6 py-3.5 transition-all duration-300 ease-out ${
                !isFullScreenVisible
                  ? "opacity-0 -translate-y-full"
                  : isFullScreenHeaderVisible
                    ? "opacity-100 translate-y-0 delay-75"
                    : "opacity-0 -translate-y-full pointer-events-none"
              }`}
            >
              <div className="max-w-4xl mx-auto flex items-center justify-between gap-4 flex-wrap">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="shrink-0 text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/70">
                      {fullScreenSummary.mode}
                    </span>
                    <h2 className="text-sm font-medium text-zinc-950 truncate">
                      {fullScreenSummary.pageTitle || extractDomain(fullScreenSummary.url)}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                    <span className="truncate" title={fullScreenSummary.url}>
                      {extractDomain(fullScreenSummary.url)}
                    </span>
                    <span>•</span>
                    <span className="shrink-0">{formatDate(fullScreenSummary.createdAt)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleToggleSummarySpeech(fullScreenSummary)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                      playingSummaryId === fullScreenSummary.id && speechState !== "idle"
                        ? "bg-blue-50 text-blue-700 border-blue-200"
                        : "text-zinc-700 hover:text-zinc-950 bg-white hover:bg-zinc-50 border-zinc-200"
                    }`}
                    title={
                      playingSummaryId === fullScreenSummary.id && speechState === "playing"
                        ? "Pause audio"
                        : playingSummaryId === fullScreenSummary.id && speechState === "paused"
                          ? "Resume audio"
                          : "Listen to summary"
                    }
                  >
                    {playingSummaryId === fullScreenSummary.id && speechState === "playing" ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </>
                    ) : playingSummaryId === fullScreenSummary.id && speechState === "paused" ? (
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

                  {playingSummaryId === fullScreenSummary.id && speechState !== "idle" && (
                    <>
                      <button
                        onClick={handleCycleSpeechRate}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100"
                        title="Change playback speed"
                      >
                        {speechRate}x
                      </button>
                      <button
                        onClick={handleStopSpeech}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-zinc-600 hover:text-red-600 bg-white hover:bg-zinc-50 border border-zinc-200"
                        title="Stop audio"
                      >
                        <Square className="w-3 h-3 fill-current" />
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => handleCopyFullScreenSummary(fullScreenSummary)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-zinc-700 hover:text-zinc-950 bg-white hover:bg-zinc-50 border border-zinc-200 transition-colors"
                    title="Copy summary as Markdown"
                  >
                    {copiedFullScreen ? (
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
                    onClick={() => handleDownloadFullScreenSummary(fullScreenSummary)}
                    disabled={downloadingSummaryId === fullScreenSummary.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-zinc-700 hover:text-zinc-950 bg-white hover:bg-zinc-50 border border-zinc-200 disabled:opacity-60 transition-colors"
                    title="Download summary (.md) and audio (.mp3) as .zip"
                  >
                    {downloadingSummaryId === fullScreenSummary.id ? (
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

                  {fullScreenSummary.url && (
                    <a
                      href={fullScreenSummary.url}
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
                    onClick={closeFullScreenSummary}
                    disabled={
                      playingSummaryId === fullScreenSummary.id &&
                      speechState !== "idle"
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-white bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    title={
                      playingSummaryId === fullScreenSummary.id &&
                      speechState !== "idle"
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
                const delta = currentScrollTop - lastFullScreenScrollTopRef.current;

                if (currentScrollTop <= 16) {
                  setIsFullScreenHeaderVisible(true);
                } else if (delta > 8) {
                  setIsFullScreenHeaderVisible(false);
                } else if (delta < -8) {
                  setIsFullScreenHeaderVisible(true);
                }
                lastFullScreenScrollTopRef.current = currentScrollTop;
              }}
              className={`h-full overflow-y-auto px-6 pt-24 pb-28 transition-opacity duration-150 ${
                isFullScreenVisible ? "opacity-100 delay-75" : "opacity-0"
              }`}
            >
              <article className="max-w-3xl mx-auto bg-white border border-zinc-200 rounded-2xl p-8 shadow-sm">
                <MarkdownRenderer content={fullScreenSummary.content} />
              </article>
            </div>
          </div>
        </>
      )}

      {/* Confirmation Modal */}
      {confirmDialog && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-zinc-950/30 backdrop-blur-sm p-4"
          onClick={() => setConfirmDialog(null)}
        >
          <div
            className="w-full max-w-sm bg-white border border-zinc-200 rounded-xl p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h3 className="text-base font-medium text-zinc-950">
                {confirmDialog.title}
              </h3>
              <p className="text-xs text-zinc-600 leading-relaxed">
                {confirmDialog.message}
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmDialog(null)}
                className="px-3.5 py-1.5 rounded-lg text-xs text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 border border-zinc-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const action = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  action();
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs text-white transition-colors ${
                  confirmDialog.variant === "danger"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Audio Summary Player Bar (en-IN-NeerjaNeural MP3, smooth slide-in / slide-out) */}
      {renderedAudioSummary && (
        <div
          className={`fixed bottom-5 left-1/2 z-[120] w-[min(94vw,600px)] bg-white/95 backdrop-blur-md border border-zinc-200 shadow-lg rounded-2xl px-4 py-3 flex items-center gap-3 will-change-transform transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isAudioBarVisible
              ? "-translate-x-1/2 translate-y-0 opacity-100 pointer-events-auto"
              : "-translate-x-1/2 translate-y-[calc(100%+24px)] opacity-0 pointer-events-none"
          }`}
        >
          <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
            {speechState === "loading" ? (
              <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
            ) : (
              <Volume2 className="w-4 h-4 text-blue-600" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 mb-1">
              <p className="text-xs font-medium text-zinc-900 truncate">
                {renderedAudioSummary.pageTitle || extractDomain(renderedAudioSummary.url) || "Audio Summary"}
              </p>
              <span className="text-[10px] text-zinc-500 shrink-0 tabular-nums">
                {speechState === "loading"
                  ? "Generating audio..."
                  : `${formatAudioTime(audioProgress.current)} / ${formatAudioTime(audioProgress.duration)}`}
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={audioProgress.duration > 0 ? audioProgress.duration : 1}
              step={0.1}
              value={Math.min(audioProgress.current, audioProgress.duration || 1)}
              disabled={audioProgress.duration <= 0 || speechState === "loading"}
              onChange={(e) => handleSeekAudio(parseFloat(e.target.value))}
              className="w-full h-1.5 accent-blue-600 cursor-pointer disabled:opacity-40"
              aria-label="Audio playback progress"
            />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => handleSeekAudio(audioProgress.current - 10)}
              disabled={audioProgress.duration <= 0 || speechState === "loading"}
              className="p-1.5 rounded-lg text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 disabled:opacity-30 transition-colors"
              title="Back 10 seconds"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => void handleToggleSummarySpeech(renderedAudioSummary)}
              disabled={speechState === "loading"}
              className="p-2 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white transition-colors shadow-sm"
              title={speechState === "playing" ? "Pause" : "Resume"}
            >
              {speechState === "loading" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : speechState === "playing" ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5 ml-0.5" />
              )}
            </button>

            <button
              onClick={() => handleSeekAudio(audioProgress.current + 10)}
              disabled={audioProgress.duration <= 0 || speechState === "loading"}
              className="p-1.5 rounded-lg text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 disabled:opacity-30 transition-colors"
              title="Forward 10 seconds"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={handleCycleSpeechRate}
              className="px-2 py-1 ml-0.5 text-[11px] font-medium bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-lg text-zinc-700 transition-colors"
              title="Change playback speed"
            >
              {speechRate}x
            </button>

            <button
              onClick={handleStopSpeech}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors"
              title="Stop & close player"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          </div>
        </div>
      )}
      {/* Export Progress Toast */}
      {exportProgress && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 right-5 z-[130] w-[min(92vw,320px)] bg-white/95 backdrop-blur-md border border-zinc-200 shadow-lg rounded-xl p-3.5 space-y-2 transition-all duration-300"
        >
          <div className="flex items-start gap-2.5">
            {exportProgress.status === "done" ? (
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
                {exportProgress.status === "done"
                  ? `Exported ${exportProgress.label}`
                  : `Bundling ${exportProgress.label}`}
              </p>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                {exportProgress.step}
              </p>
            </div>
          </div>
          <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ease-out ${
                exportProgress.status === "done" ? "bg-emerald-500" : "bg-blue-600"
              }`}
              style={{
                width: `${
                  exportProgress.total > 0
                    ? Math.max(
                        12,
                        Math.min(
                          100,
                          Math.round(
                            (exportProgress.completed / exportProgress.total) * 100,
                          ),
                        ),
                      )
                    : 100
                }%`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

