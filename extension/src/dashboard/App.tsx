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
  UploadCloud,
  RefreshCw,
  Volume2,
  Pause,
  Play,
  Square,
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
import { SpeedSelector } from "../components/SpeedSelector";

import {
  AudioPlaybackState,
  COLOR_STYLES,
  ConfirmDialogState,
  ExportProgressState,
  TabType,
  WebsiteGroup,
} from "./types";
import {
  buildRouteMarkdown,
  buildSiteMarkdown,
  buildSummaryAudioFilename,
  triggerBlobDownload,
} from "./utils/export";
import { ConfirmModal } from "./components/ConfirmModal";
import { ExportProgressToast } from "./components/ExportProgressToast";
import { AudioPlayerBar } from "./components/AudioPlayerBar";
import { FullScreenSummaryModal } from "./components/FullScreenSummaryModal";
import { ProfileTab } from "./components/ProfileTab";
import { GroupedItemsTab } from "./components/GroupedItemsTab";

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
  const [exportProgress, setExportProgress] = useState<ExportProgressState | null>(null);
  const exportDoneTimerRef = useRef<number | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioBlobCacheRef = useRef<Map<string, Blob>>(new Map());
  const audioObjectUrlRef = useRef<string | null>(null);
  const audioRequestTokenRef = useRef<number>(0);
  const [playingSummaryId, setPlayingSummaryId] = useState<string | null>(null);
  const [speechState, setSpeechState] = useState<AudioPlaybackState>("idle");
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
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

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

  const handleSelectSpeechRate = (nextRate: number) => {
    setSpeechRate(nextRate);
    if (audioElRef.current) {
      audioElRef.current.playbackRate = nextRate;
    }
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
          <ProfileTab
            allSiteStats={allSiteStats}
            annotationsCount={annotations.length}
            notesCount={notes.length}
            summariesCount={summaries.length}
            dailyActivity={dailyActivity}
            summaryModeCounts={summaryModeCounts}
            onSelectTab={setActiveTab}
            onSetSearchQuery={setSearchQuery}
          />
        )}

        {activeTab !== "profile" && (
          <GroupedItemsTab
            activeTab={activeTab}
            searchQuery={searchQuery}
            websiteGroups={websiteGroups}
            expandedGroups={expandedGroups}
            expandedSummaries={expandedSummaries}
            highlightedItemId={highlightedItemId}
            downloadingSummaryId={downloadingSummaryId}
            copiedDomain={copiedDomain}
            copiedRoute={copiedRoute}
            playingSummaryId={playingSummaryId}
            speechState={speechState}
            speechRate={speechRate}
            onToggleGroupExpanded={toggleGroupExpanded}
            onToggleSummaryExpanded={toggleSummaryExpanded}
            onDownloadSite={handleDownloadSiteMarkdown}
            onCopySite={(g) => void handleCopySiteMarkdown(g)}
            onDownloadRoute={handleDownloadRouteMarkdown}
            onCopyRoute={(d, r, items) => void handleCopyRouteMarkdown(d, r, items)}
            onDeleteAnnotation={handleDeleteAnnotation}
            onDeleteNote={handleDeleteNote}
            onDeleteSummary={handleDeleteSummary}
            onOpenFullScreenSummary={openFullScreenSummary}
            onToggleSummarySpeech={(s) => void handleToggleSummarySpeech(s)}
            onSelectSpeechRate={handleSelectSpeechRate}
            onStopSpeech={handleStopSpeech}
          />
        )}

      </main>

      <FullScreenSummaryModal
        summary={fullScreenSummary}
        isVisible={isFullScreenVisible}
        originRect={fullScreenOriginRect}
        isHeaderVisible={isFullScreenHeaderVisible}
        onHeaderVisibilityChange={setIsFullScreenHeaderVisible}
        lastScrollTopRef={lastFullScreenScrollTopRef}
        playingSummaryId={playingSummaryId}
        speechState={speechState}
        speechRate={speechRate}
        copied={copiedFullScreen}
        isDownloading={Boolean(
          fullScreenSummary && downloadingSummaryId === fullScreenSummary.id,
        )}
        onToggleSpeech={(s) => void handleToggleSummarySpeech(s)}
        onSelectRate={handleSelectSpeechRate}
        onStopSpeech={handleStopSpeech}
        onCopy={(s) => void handleCopyFullScreenSummary(s)}
        onDownload={handleDownloadFullScreenSummary}
        onClose={closeFullScreenSummary}
      />

      <ConfirmModal dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />

      <AudioPlayerBar
        summary={renderedAudioSummary}
        isVisible={isAudioBarVisible}
        playbackState={speechState}
        rate={speechRate}
        progress={audioProgress}
        onTogglePlayPause={(s) => void handleToggleSummarySpeech(s)}
        onSeek={handleSeekAudio}
        onSelectRate={handleSelectSpeechRate}
        onStop={handleStopSpeech}
      />

      <ExportProgressToast progress={exportProgress} />
    </div>
  );
}

