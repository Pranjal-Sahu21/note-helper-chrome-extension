/**
 * Selection module stub — Future Phase 2 implementation.
 */
export function getSelectedText(): string {
  return window.getSelection()?.toString().trim() || "";
}
