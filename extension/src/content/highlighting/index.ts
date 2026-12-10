import { AnnotationColor } from "../../types/annotation";

const COLOR_MAP: Record<
  AnnotationColor,
  { bg: string; text: string; border: string }
> = {
  yellow: {
    bg: "rgba(250, 204, 21, 0.35)",
    text: "inherit",
    border: "rgba(234, 179, 8, 0.6)",
  },
  green: {
    bg: "rgba(74, 222, 128, 0.35)",
    text: "inherit",
    border: "rgba(34, 197, 94, 0.6)",
  },
  blue: {
    bg: "rgba(96, 165, 250, 0.35)",
    text: "inherit",
    border: "rgba(59, 130, 246, 0.6)",
  },
  pink: {
    bg: "rgba(244, 114, 182, 0.35)",
    text: "inherit",
    border: "rgba(236, 72, 153, 0.6)",
  },
  orange: {
    bg: "rgba(249, 115, 22, 0.35)",
    text: "inherit",
    border: "rgba(234, 88, 12, 0.6)",
  },
};

export function createNoteBadge(annotationId: string): HTMLElement {
  const badge = document.createElement("span");
  badge.className = "pagegist-note-badge";
  badge.setAttribute("data-pagegist-id", annotationId);
  badge.title = "View attached note";
  badge.textContent = "✏️";
  badge.style.display = "inline-flex";
  badge.style.alignItems = "center";
  badge.style.justifyContent = "center";
  badge.style.marginLeft = "3px";
  badge.style.padding = "0 2px";
  badge.style.fontSize = "11px";
  badge.style.cursor = "pointer";
  badge.style.userSelect = "none";
  badge.style.verticalAlign = "middle";
  badge.style.lineHeight = "1";
  return badge;
}

export function addNoteBadgeToHighlight(annotationId: string): void {
  const marks = document.querySelectorAll<HTMLElement>(
    `mark[data-pagegist-id="${annotationId}"]`
  );
  if (!marks.length) return;
  const lastMark = marks[marks.length - 1];
  if (!lastMark.querySelector(`.pagegist-note-badge[data-pagegist-id="${annotationId}"]`)) {
    lastMark.appendChild(createNoteBadge(annotationId));
  }
}

export function removeNoteBadgeFromHighlight(annotationId: string): void {
  const badges = document.querySelectorAll<HTMLElement>(
    `.pagegist-note-badge[data-pagegist-id="${annotationId}"]`
  );
  badges.forEach((b) => b.remove());
}

function createMarkElement(
  color: AnnotationColor,
  annotationId?: string,
): HTMLElement {
  const styles = COLOR_MAP[color] || COLOR_MAP.yellow;
  const mark = document.createElement("mark");
  mark.className = `pagegist-highlight pagegist-highlight-${color}`;
  if (annotationId) {
    mark.setAttribute("data-pagegist-id", annotationId);
  }
  mark.style.backgroundColor = styles.bg;
  mark.style.color = styles.text;
  mark.style.borderBottom = `2px solid ${styles.border}`;
  mark.style.borderRadius = "2px";
  mark.style.padding = "0 1px";
  mark.style.cursor = "pointer";
  return mark;
}

export function applyHighlight(
  range: Range,
  color: AnnotationColor = "yellow",
  annotationId?: string,
  hasNote?: boolean
): HTMLElement[] {
  const createdMarks: HTMLElement[] = [];

  if (
    range.startContainer === range.endContainer &&
    range.startContainer.nodeType === Node.TEXT_NODE
  ) {
    try {
      const mark = createMarkElement(color, annotationId);
      range.surroundContents(mark);
      createdMarks.push(mark);
    } catch {
      // Ignore single-node surround errors
    }
  } else {
    try {
      const root =
        range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
          ? range.commonAncestorContainer
          : range.commonAncestorContainer.parentElement || document.body;

      const slices: Array<{ node: Text; start: number; end: number }> = [];
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      let current: Node | null = walker.nextNode();

      while (current) {
        const parentEl = current.parentElement;
        const isIgnored =
          !parentEl ||
          Boolean(parentEl.closest(".pagegist-note-badge")) ||
          parentEl.tagName === "SCRIPT" ||
          parentEl.tagName === "STYLE" ||
          parentEl.tagName === "NOSCRIPT";

        if (!isIgnored && range.intersectsNode(current)) {
          const textNode = current as Text;
          const start =
            textNode === range.startContainer ? range.startOffset : 0;
          const end =
            textNode === range.endContainer ? range.endOffset : textNode.length;
          if (end > start && textNode.data.slice(start, end).length > 0) {
            slices.push({ node: textNode, start, end });
          }
        }
        current = walker.nextNode();
      }

      for (const slice of slices) {
        const subRange = document.createRange();
        subRange.setStart(slice.node, slice.start);
        subRange.setEnd(slice.node, slice.end);
        const mark = createMarkElement(color, annotationId);
        subRange.surroundContents(mark);
        createdMarks.push(mark);
      }
    } catch {
      // Ignore fallback errors on complex selections
    }
  }

  if (annotationId && hasNote && createdMarks.length > 0) {
    addNoteBadgeToHighlight(annotationId);
  }

  return createdMarks;
}

export function removeHighlightFromDom(annotationId: string): boolean {
  removeNoteBadgeFromHighlight(annotationId);

  const marks = document.querySelectorAll<HTMLElement>(
    `mark[data-pagegist-id="${annotationId}"]`
  );
  if (!marks.length) return false;

  marks.forEach((mark) => {
    const parent = mark.parentNode;
    if (parent) {
      while (mark.firstChild) {
        parent.insertBefore(mark.firstChild, mark);
      }
      parent.removeChild(mark);
      parent.normalize();
    }
  });

  return true;
}
