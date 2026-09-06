import { AnnotationAnchor } from "../../types/annotation";

/**
 * Annotation anchoring module stub — Future Phase 4 implementation.
 */
export function createAnchorFromRange(range: Range): AnnotationAnchor {
  return {
    startContainerPath:
      range.startContainer.parentElement?.tagName.toLowerCase() || "body",
    endContainerPath:
      range.endContainer.parentElement?.tagName.toLowerCase() || "body",
    startOffset: range.startOffset,
    endOffset: range.endOffset,
    exactText: range.toString(),
  };
}
