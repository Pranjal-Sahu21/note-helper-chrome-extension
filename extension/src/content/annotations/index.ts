import { AnnotationAnchor } from "../../types/annotation";
import { getDomPath } from "../selection";

const CONTEXT_LENGTH = 32;

function isIgnoredTextNode(node: Node): boolean {
  const parent = node.parentElement;
  if (!parent) return true;
  if (parent.closest(".pagegist-note-badge")) return true;
  const tag = parent.tagName;
  return tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT";
}

function getElementForContainer(container: Node): Element {
  if (container.nodeType === Node.ELEMENT_NODE) {
    return container as Element;
  }
  return container.parentElement || document.body;
}

/**
 * Computes the character offset of (container, offset) relative to the start of `rootElement`.
 */
function getOffsetWithinElement(
  rootElement: Element,
  container: Node,
  offset: number,
): number {
  if (container === rootElement) {
    let total = 0;
    const childNodes = rootElement.childNodes;
    const limit = Math.min(offset, childNodes.length);
    for (let i = 0; i < limit; i++) {
      const walker = document.createTreeWalker(
        childNodes[i],
        NodeFilter.SHOW_TEXT,
        null,
      );
      if (childNodes[i].nodeType === Node.TEXT_NODE && !isIgnoredTextNode(childNodes[i])) {
        total += childNodes[i].textContent?.length || 0;
      }
      let t: Node | null = walker.nextNode();
      while (t) {
        if (!isIgnoredTextNode(t)) {
          total += t.textContent?.length || 0;
        }
        t = walker.nextNode();
      }
    }
    return total;
  }

  let accumulated = 0;
  const walker = document.createTreeWalker(
    rootElement,
    NodeFilter.SHOW_TEXT,
    null,
  );
  let current: Node | null = walker.nextNode();
  while (current) {
    if (current === container) {
      return accumulated + offset;
    }
    if (!isIgnoredTextNode(current)) {
      accumulated += current.textContent?.length || 0;
    }
    current = walker.nextNode();
  }

  return offset;
}

interface TextSegment {
  node: Text;
  start: number;
  end: number;
}

function collectDocumentTextSegments(root: Node): {
  fullText: string;
  segments: TextSegment[];
} {
  const segments: TextSegment[] = [];
  const parts: string[] = [];
  let cursor = 0;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  let node: Node | null = walker.nextNode();
  while (node) {
    if (!isIgnoredTextNode(node)) {
      const text = node.textContent || "";
      if (text.length > 0) {
        segments.push({
          node: node as Text,
          start: cursor,
          end: cursor + text.length,
        });
        parts.push(text);
        cursor += text.length;
      }
    }
    node = walker.nextNode();
  }

  return { fullText: parts.join(""), segments };
}

function findPointInSegments(
  segments: TextSegment[],
  globalOffset: number,
  isEnd = false,
): { node: Text; offset: number } | null {
  if (segments.length === 0) return null;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (isEnd ? globalOffset <= seg.end : globalOffset < seg.end) {
      return {
        node: seg.node,
        offset: Math.max(0, Math.min(globalOffset - seg.start, seg.node.length)),
      };
    }
  }

  const last = segments[segments.length - 1];
  return { node: last.node, offset: last.node.length };
}

function extractContextAroundRange(range: Range): {
  prefixText: string;
  suffixText: string;
} {
  if (!document.body) return { prefixText: "", suffixText: "" };
  const { fullText, segments } = collectDocumentTextSegments(document.body);

  let startGlobal = -1;
  let endGlobal = -1;

  for (const seg of segments) {
    if (seg.node === range.startContainer) {
      startGlobal = seg.start + range.startOffset;
    }
    if (seg.node === range.endContainer) {
      endGlobal = seg.start + range.endOffset;
    }
  }

  if (startGlobal === -1) {
    const startEl = getElementForContainer(range.startContainer);
    const localStart = getOffsetWithinElement(
      startEl,
      range.startContainer,
      range.startOffset,
    );
    const firstSeg = segments.find((s) => startEl.contains(s.node));
    if (firstSeg) startGlobal = firstSeg.start + localStart;
  }

  if (endGlobal === -1) {
    const endEl = getElementForContainer(range.endContainer);
    const localEnd = getOffsetWithinElement(
      endEl,
      range.endContainer,
      range.endOffset,
    );
    const firstSeg = segments.find((s) => endEl.contains(s.node));
    if (firstSeg) endGlobal = firstSeg.start + localEnd;
  }

  const prefixText =
    startGlobal > 0
      ? fullText.slice(Math.max(0, startGlobal - CONTEXT_LENGTH), startGlobal)
      : "";
  const suffixText =
    endGlobal >= 0
      ? fullText.slice(endGlobal, Math.min(fullText.length, endGlobal + CONTEXT_LENGTH))
      : "";

  return { prefixText, suffixText };
}

function scoreCandidateContext(
  fullText: string,
  matchStart: number,
  matchEnd: number,
  prefixText?: string,
  suffixText?: string,
): number {
  let score = 0;

  if (prefixText) {
    const actualPrefix = fullText.slice(
      Math.max(0, matchStart - prefixText.length),
      matchStart,
    );
    if (actualPrefix === prefixText) {
      score += prefixText.length * 2;
    } else {
      let matched = 0;
      const len = Math.min(actualPrefix.length, prefixText.length);
      for (let i = 1; i <= len; i++) {
        if (actualPrefix[actualPrefix.length - i] === prefixText[prefixText.length - i]) {
          matched++;
        } else {
          break;
        }
      }
      score += matched;
    }
  }

  if (suffixText) {
    const actualSuffix = fullText.slice(
      matchEnd,
      Math.min(fullText.length, matchEnd + suffixText.length),
    );
    if (actualSuffix === suffixText) {
      score += suffixText.length * 2;
    } else {
      let matched = 0;
      const len = Math.min(actualSuffix.length, suffixText.length);
      for (let i = 0; i < len; i++) {
        if (actualSuffix[i] === suffixText[i]) {
          matched++;
        } else {
          break;
        }
      }
      score += matched;
    }
  }

  return score;
}

export function createAnchorFromRange(range: Range): AnnotationAnchor {
  const exactText = range.toString().trim();
  const startElem = getElementForContainer(range.startContainer);
  const endElem = getElementForContainer(range.endContainer);

  const startPath = getDomPath(startElem);
  const endPath = getDomPath(endElem);

  const startOffset = getOffsetWithinElement(
    startElem,
    range.startContainer,
    range.startOffset,
  );
  const endOffset = getOffsetWithinElement(
    endElem,
    range.endContainer,
    range.endOffset,
  );

  let prefixText = "";
  let suffixText = "";
  try {
    ({ prefixText, suffixText } = extractContextAroundRange(range));
  } catch {
    // Ignore context extraction errors on complex ranges
  }

  return {
    startContainerPath: startPath,
    endContainerPath: endPath,
    startOffset,
    endOffset,
    exactText,
    prefixText,
    suffixText,
  };
}

function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function restoreRangeFromAnchor(anchor: AnnotationAnchor): Range | null {
  if (!anchor || !anchor.exactText) return null;

  const expectedNormalized = normalizeWhitespace(anchor.exactText);
  if (!expectedNormalized) return null;

  // 1. Primary Strategy: DOM Selector Path + Element-Relative Offsets
  try {
    const startElem = document.querySelector(anchor.startContainerPath);
    const endElem = document.querySelector(anchor.endContainerPath);

    if (startElem && endElem) {
      const startText = findTextNodeAtOffset(startElem, anchor.startOffset, false);
      const endText = findTextNodeAtOffset(endElem, anchor.endOffset, true);

      if (startText.node && endText.node) {
        const range = document.createRange();
        range.setStart(startText.node, startText.offset);
        range.setEnd(endText.node, endText.offset);

        const rangeText = range.toString().trim();
        if (
          rangeText.length > 0 &&
          (rangeText === anchor.exactText ||
            normalizeWhitespace(rangeText) === expectedNormalized)
        ) {
          return range;
        }
      }
    }
  } catch {
    // Ignore DOM path resolution errors
  }

  // 2. Fallback Strategy: Cross-Node Text Search with Prefix/Suffix Disambiguation
  try {
    if (!document.body) return null;
    const { fullText, segments } = collectDocumentTextSegments(document.body);
    if (!fullText || segments.length === 0) return null;

    const target = anchor.exactText;
    const candidates: Array<{ start: number; end: number; score: number }> = [];
    let searchFrom = 0;

    while (searchFrom <= fullText.length - target.length) {
      const idx = fullText.indexOf(target, searchFrom);
      if (idx === -1) break;
      const end = idx + target.length;
      const score = scoreCandidateContext(
        fullText,
        idx,
        end,
        anchor.prefixText,
        anchor.suffixText,
      );
      candidates.push({ start: idx, end, score });
      searchFrom = idx + 1;
    }

    if (candidates.length > 0) {
      candidates.sort((a, b) => b.score - a.score);
      const best = candidates[0];
      const startPoint = findPointInSegments(segments, best.start, false);
      const endPoint = findPointInSegments(segments, best.end, true);

      if (startPoint && endPoint) {
        const range = document.createRange();
        range.setStart(startPoint.node, startPoint.offset);
        range.setEnd(endPoint.node, endPoint.offset);
        return range;
      }
    }
  } catch {
    // Ignore text search errors
  }

  return null;
}

function findTextNodeAtOffset(
  element: Node,
  targetOffset: number,
  isEnd = false,
): { node: Node | null; offset: number } {
  if (element.nodeType === Node.TEXT_NODE) {
    return {
      node: element,
      offset: Math.min(targetOffset, element.textContent?.length || 0),
    };
  }

  let accumulated = 0;
  let lastValidNode: Node | null = null;
  const treeWalker = document.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT,
    null,
  );
  let child: Node | null = treeWalker.nextNode();

  while (child) {
    if (!isIgnoredTextNode(child)) {
      const length = child.textContent?.length || 0;
      lastValidNode = child;
      const matches = isEnd
        ? accumulated + length >= targetOffset
        : accumulated + length > targetOffset;
      if (matches) {
        return { node: child, offset: Math.max(0, targetOffset - accumulated) };
      }
      accumulated += length;
    }
    child = treeWalker.nextNode();
  }

  if (lastValidNode) {
    return {
      node: lastValidNode,
      offset: lastValidNode.textContent?.length || 0,
    };
  }

  return { node: null, offset: 0 };
}
