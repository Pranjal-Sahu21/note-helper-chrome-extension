/**
 * Highlighting module stub — Future Phase 3 implementation.
 */
export function applyHighlight(
  range: Range,
  color: string = "yellow",
): HTMLElement {
  const span = document.createElement("span");
  span.className = `webmind-highlight webmind-highlight-${color}`;
  span.style.backgroundColor =
    color === "yellow" ? "rgba(250, 204, 21, 0.4)" : "rgba(99, 102, 241, 0.4)";
  range.surroundContents(span);
  return span;
}
