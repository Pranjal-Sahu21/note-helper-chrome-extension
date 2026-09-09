import { getActiveSelection } from "./selection";
import { createAnchorFromRange } from "./annotations";
import { applyHighlight } from "./highlighting";
import { injectFloatingToolbar, removeFloatingToolbar } from "./ui";
import { annotationStore } from "../storage/annotation-store";
import { AnnotationColor } from "../types/annotation";

console.log("[WebMind] Content script active on page:", window.location.href);

let currentSelectionRange: Range | null = null;
let currentSelectedText = "";

function handleSelectionCheck(mouseEvent?: MouseEvent) {
  const active = getActiveSelection(mouseEvent);

  if (!active) {
    // Clear toolbar if selection has been removed
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.toString().trim()) {
      removeFloatingToolbar();
      currentSelectionRange = null;
      currentSelectedText = "";
    }
    return;
  }

  console.log("[WebMind Content] Text selection detected:", active.text);

  currentSelectionRange = active.range.cloneRange();
  currentSelectedText = active.text;

  // Inject Floating Toolbar above selection
  injectFloatingToolbar(active.rect, {
    onSave: async (color: AnnotationColor, note?: string) => {
      if (!currentSelectionRange || !currentSelectedText) return;

      try {
        // 1. Create Anchor
        const anchor = createAnchorFromRange(currentSelectionRange);

        // 2. Persist Annotation to chrome.storage.local
        const annotation = await annotationStore.create({
          url: window.location.href,
          pageTitle: document.title || window.location.hostname,
          selectedText: currentSelectedText,
          note: note || undefined,
          color,
          anchor,
        });

        // 3. Apply DOM Range Highlight
        applyHighlight(currentSelectionRange, color, annotation.id);

        console.log("[WebMind] Highlight saved successfully:", annotation.id);

        // 4. Notify Background worker if available
        if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
          chrome.runtime.sendMessage({
            type: "CREATE_HIGHLIGHT",
            payload: annotation,
          });
        }
      } catch (err) {
        console.error("[WebMind] Error creating highlight:", err);
      } finally {
        currentSelectionRange = null;
        currentSelectedText = "";
      }
    },
    onClose: () => {
      currentSelectionRange = null;
      currentSelectedText = "";
    },
  });
}

// Listen to mouse release & keyboard selection events
document.addEventListener("mouseup", (event: MouseEvent) => {
  const target = event.target as HTMLElement;
  if (
    target &&
    (target.id === "webmind-toolbar-host" ||
      target.closest("#webmind-toolbar-host"))
  ) {
    return; // Don't re-trigger on clicking inside toolbar
  }
  setTimeout(() => handleSelectionCheck(event), 60);
});

document.addEventListener("keyup", (event: KeyboardEvent) => {
  if (event.key === "Shift" || event.key.startsWith("Arrow")) {
    setTimeout(handleSelectionCheck, 60);
  }
});
