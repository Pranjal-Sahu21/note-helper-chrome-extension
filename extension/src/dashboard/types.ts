import { Annotation } from "../types/annotation";
import { Note } from "../types/note";
import { Summary } from "../types/summary";

export type TabType = "all" | "highlights" | "notes" | "summaries" | "profile";

export type AudioPlaybackState = "idle" | "loading" | "playing" | "paused";

export interface WebsiteGroup {
  domain: string;
  sampleUrl?: string;
  pageTitles: string[];
  annotations: Annotation[];
  notes: Note[];
  summaries: Summary[];
  latestTimestamp: number;
}

export interface SiteStat {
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

export interface DailyActivityPoint {
  label: string;
  count: number;
}

export interface SummaryModeCounts {
  quick: number;
  detailed: number;
  study: number;
  simple: number;
}

export interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  variant?: "danger" | "primary";
  onConfirm: () => void;
}

export interface ExportProgressState {
  label: string;
  step: string;
  completed: number;
  total: number;
  status: "running" | "done";
}

export const COLOR_STYLES: Record<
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
