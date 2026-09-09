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
