export function extractDomain(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + "...";
}

export function extractRoute(url?: string): string {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    const route = parsed.pathname + parsed.search;
    return route && route !== "/" ? route : "";
  } catch {
    return "";
  }
}
