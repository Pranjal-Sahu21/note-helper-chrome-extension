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
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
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


export function htmlToMarkdown(html: string): string {
  if (!html) return "";
  const doc = new DOMParser().parseFromString(html, "text/html");

  function walk(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      return (node.textContent || "").replace(/\s+/g, " ");
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return "";

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === "pre") {
      const codeEl = el.querySelector("code");
      const langMatch = (codeEl?.className || el.className || "").match(/language-([\w-]+)/);
      const lang = langMatch ? langMatch[1] : "";
      const rawCode = (codeEl ? codeEl.textContent : el.textContent) || "";
      return `\n\n\`\`\`${lang}\n${rawCode.trimEnd()}\n\`\`\`\n\n`;
    }

    if (tag === "code") {
      const text = (el.textContent || "").trim();
      return text ? `\`${text}\`` : "";
    }

    const children = Array.from(el.childNodes).map(walk).join("");

    switch (tag) {
      case "h1":
        return `\n\n# ${children.trim()}\n\n`;
      case "h2":
        return `\n\n## ${children.trim()}\n\n`;
      case "h3":
        return `\n\n### ${children.trim()}\n\n`;
      case "h4":
      case "h5":
      case "h6":
        return `\n\n#### ${children.trim()}\n\n`;
      case "p":
        return children.trim() ? `\n\n${children.trim()}\n\n` : "";
      case "br":
        return "\n";
      case "hr":
        return "\n\n---\n\n";
      case "strong":
      case "b":
        return children.trim() ? `**${children.trim()}**` : "";
      case "em":
      case "i":
        return children.trim() ? `*${children.trim()}*` : "";
      case "blockquote":
        return `\n\n> ${children.trim().replace(/\n+/g, "\n> ")}\n\n`;
      case "ul":
        return `\n\n${Array.from(el.children)
          .map((li) => `- ${walk(li).trim()}`)
          .join("\n")}\n\n`;
      case "ol":
        return `\n\n${Array.from(el.children)
          .map((li, idx) => `${idx + 1}. ${walk(li).trim()}`)
          .join("\n")}\n\n`;
      case "li":
        return children.trim();
      default:
        return children;
    }
  }

  return walk(doc.body)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
