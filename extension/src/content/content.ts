import { getSelectedText } from "./selection";

console.log(
  "[WebMind] Content script initialized on page:",
  window.location.href,
);

// Minimal listener to verify content script responsiveness
document.addEventListener("selectionchange", () => {
  const selection = getSelectedText();
  if (selection) {
    // Selection detected (Prepared for Phase 2 toolbar trigger)
  }
});
