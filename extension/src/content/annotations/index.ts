import { AnnotationAnchor } from "../../types/annotation";
import { getDomPath } from "../selection";

export function createAnchorFromRange(range: Range): AnnotationAnchor {
  const exactText = range.toString().trim();
  const startPath = getDomPath(range.startContainer);
  const endPath = getDomPath(range.endContainer);

  // Extract surrounding context prefix & suffix text
  let prefixText = "";
  let suffixText = "";

  try {
    const startNode = range.startContainer;
    if (startNode.nodeType === Node.TEXT_NODE && startNode.textContent) {
      prefixText = startNode.textContent.substring(
        Math.max(0, range.startOffset - 30),
        range.startOffset,
      );
    }

    const endNode = range.endContainer;
    if (endNode.nodeType === Node.TEXT_NODE && endNode.textContent) {
      suffixText = endNode.textContent.substring(
        range.endOffset,
        Math.min(endNode.textContent.length, range.endOffset + 30),
      );
    }
  } catch {
    // Ignore context extraction errors on complex ranges
  }

  return {
    startContainerPath: startPath,
    endContainerPath: endPath,
    startOffset: range.startOffset,
    endOffset: range.endOffset,
    exactText,
    prefixText,
    suffixText,
  };
}

export function restoreRangeFromAnchor(anchor: AnnotationAnchor): Range | null {
  if (!anchor || !anchor.exactText) return null;

  // 1. Primary Strategy: DOM Selector Path Matching
  try {
    const startElem = document.querySelector(anchor.startContainerPath);
    const endElem = document.querySelector(anchor.endContainerPath);

    if (startElem && endElem) {
      const startText = findTextNodeAtOffset(startElem, anchor.startOffset);
      const endText = findTextNodeAtOffset(endElem, anchor.endOffset);

      if (startText.node && endText.node) {
        const range = document.createRange();
        range.setStart(startText.node, startText.offset);
        range.setEnd(endText.node, endText.offset);

        const rangeText = range.toString().trim();
        if (rangeText.length > 0 && (rangeText.includes(anchor.exactText) || anchor.exactText.includes(rangeText))) {
          return range;
        }
      }
    }
  } catch {
    // Ignore DOM path resolution errors
  }

  // 2. Fallback Strategy: Exact Text Search in DOM Tree Walker
  try {
    const treeWalker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      null,
    );
    let currentNode: Node | null = treeWalker.nextNode();

    while (currentNode) {
      const text = currentNode.textContent || "";
      const index = text.indexOf(anchor.exactText);
      if (index !== -1) {
        const range = document.createRange();
        range.setStart(currentNode, index);
        range.setEnd(currentNode, index + anchor.exactText.length);
        return range;
      }
      currentNode = treeWalker.nextNode();
    }
  } catch {
    // Ignore text search errors
  }

  return null;
}

function findTextNodeAtOffset(
  element: Node,
  targetOffset: number,
): { node: Node | null; offset: number } {
  if (element.nodeType === Node.TEXT_NODE) {
    return {
      node: element,
      offset: Math.min(targetOffset, element.textContent?.length || 0),
    };
  }

  let accumulated = 0;
  const treeWalker = document.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT,
    null,
  );
  let child: Node | null = treeWalker.nextNode();

  while (child) {
    const length = child.textContent?.length || 0;
    if (accumulated + length >= targetOffset) {
      return { node: child, offset: targetOffset - accumulated };
    }
    accumulated += length;
    child = treeWalker.nextNode();
  }

  const firstChild = element.firstChild;
  const firstTextNode =
    firstChild && firstChild.nodeType === Node.TEXT_NODE ? firstChild : null;
  return { node: firstTextNode, offset: 0 };
}

