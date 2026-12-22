import { Annotation } from "../../types/annotation";
import { Note } from "../../types/note";
import { Summary } from "../../types/summary";
import { formatDate } from "../../lib/utils";
import { WebsiteGroup } from "../types";

export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function buildSummaryAudioFilename(summary: Summary, index: number): string {
  const raw = (summary.pageTitle || summary.mode || "summary")
    .toLowerCase()
    .replace(/[^a-z0-9.-]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `audio/${String(index + 1).padStart(2, "0")}-${raw || "summary"}.mp3`;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildSiteMarkdown(group: WebsiteGroup): string {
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
      lines.push(`> *Source:* ${a.url} (${formatDate(a.createdAt)})`, "");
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
}

export function buildRouteMarkdown(
  domain: string,
  route: string,
  items: {
    annotations: Annotation[];
    notes: Note[];
    summaries: Summary[];
  },
): string {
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
}
