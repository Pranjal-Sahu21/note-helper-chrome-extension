import { extractPageContent } from "./extraction";
import { getActiveSelection } from "./selection";
import { createAnchorFromRange, restoreRangeFromAnchor } from "./annotations";
import {
  applyHighlight,
  removeHighlightFromDom,
  addNoteBadgeToHighlight,
  removeNoteBadgeFromHighlight,
} from "./highlighting";
import {
  injectFloatingToolbar,
  injectHighlightMenu,
  removeFloatingToolbar,
  isToolbarActiveAndFocused,
} from "./ui";
import { annotationStore } from "../storage/annotation-store";
import { AnnotationColor } from "../types/annotation";

console.log("[PageGist] Content script active on page:", window.location.href);

let currentSelectionRange: Range | null = null;
let currentSelectedText = "";

function getCleanUrl(): string {
  let url = window.location.href;
  url = url.replace(/([#&?])wm_hl=([^&]+)(&?)/, (match, p1, id, p3) => {
    if (p3 === '&') return p1;
    return '';
  });
  if (url.endsWith('?')) url = url.slice(0, -1);
  if (url.endsWith('#')) url = url.slice(0, -1);
  return url;
}

function getHighlightTargetId(): string | null {
  const match = window.location.href.match(/[#&?]wm_hl=([^&]+)/);
  return match ? match[1] : null;
}

async function restoreStoredHighlights() {
  try {
    const cleanUrl = getCleanUrl();
    const list = await annotationStore.getByUrl(cleanUrl);
    for (const ann of list) {
      if (ann.anchor) {
        const range = restoreRangeFromAnchor(ann.anchor);
        if (range) {
          applyHighlight(range, ann.color, ann.id, !!ann.note);
        }
      }
    }

    const targetId = getHighlightTargetId();
    if (targetId) {
      setTimeout(() => {
        const targetElement = document.querySelector(`mark[data-pagegist-id="${targetId}"]`) as HTMLElement;
        if (targetElement) {
          targetElement.scrollIntoView({ behavior: "smooth", block: "center" });
          targetElement.style.transition = "outline 0.3s ease";
          targetElement.style.outline = "3px solid #3b82f6";
          targetElement.style.outlineOffset = "2px";
          setTimeout(() => {
            targetElement.style.outline = "none";
          }, 2000);
        }
      }, 500);
    }
  } catch (err) {
    console.error("[PageGist] Failed to restore page highlights:", err);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    restoreStoredHighlights();
  });
} else {
  restoreStoredHighlights();
}

function handleSelectionCheck(mouseEvent?: MouseEvent) {
  if (isToolbarActiveAndFocused()) {
    return;
  }

  const active = getActiveSelection(mouseEvent);

  if (!active) {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.toString().trim()) {
      removeFloatingToolbar();
      currentSelectionRange = null;
      currentSelectedText = "";
    }
    return;
  }

  currentSelectionRange = active.range.cloneRange();
  currentSelectedText = active.text;

  // Inject Floating Toolbar above selection
  injectFloatingToolbar(active.rect, {
    onSave: async (color: AnnotationColor, note?: string) => {
      if (!currentSelectionRange || !currentSelectedText) return;

      try {
        const anchor = createAnchorFromRange(currentSelectionRange);
        const annotation = await annotationStore.create({
          url: getCleanUrl(),
          pageTitle: document.title || window.location.hostname,
          selectedText: currentSelectedText,
          note: note || undefined,
          color,
          anchor,
        });

        applyHighlight(currentSelectionRange, color, annotation.id, !!note);

        if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
          chrome.runtime.sendMessage({
            type: "CREATE_HIGHLIGHT",
            payload: annotation,
          });
        }
      } catch (err) {
        console.error("[PageGist] Error creating highlight:", err);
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

// Click listener to handle both selection and existing highlight clicks
document.addEventListener("click", (event: MouseEvent) => {
  const target = event.target as HTMLElement;

  const badgeTarget = target?.closest<HTMLElement>(".pagegist-note-badge");
  const markTarget = target?.closest<HTMLElement>("mark.pagegist-highlight");

  // 1. Check if clicking on an existing PageGist Highlight mark or note badge
  if (badgeTarget || markTarget) {
    event.stopPropagation();
    const annotationId = (badgeTarget || markTarget)?.getAttribute("data-pagegist-id");
    const elementForRect = badgeTarget || markTarget;
    if (annotationId && elementForRect) {
      const rect = elementForRect.getBoundingClientRect();
      annotationStore.getById(annotationId).then((ann) => {
        injectHighlightMenu(rect, {
          currentNote: ann?.note,
          autoOpenNote: !!badgeTarget || !!ann?.note,
          onDelete: async () => {
            removeHighlightFromDom(annotationId);
            await annotationStore.delete(annotationId);
            if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
              chrome.runtime.sendMessage({
                type: "DELETE_HIGHLIGHT",
                payload: { id: annotationId },
              });
            }
          },
          onSaveNote: async (newNote: string) => {
            await annotationStore.update(annotationId, { note: newNote || undefined });
            if (newNote && newNote.trim()) {
              addNoteBadgeToHighlight(annotationId);
            } else {
              removeNoteBadgeFromHighlight(annotationId);
            }
          },
        });
      });
    }
    return;
  }

  // 2. Otherwise handle text selection check
  if (
    target &&
    (target.id === "pagegist-toolbar-host" ||
      target.closest("#pagegist-toolbar-host"))
  ) {
    return; // Don't re-trigger on clicking inside toolbar
  }

  setTimeout(() => handleSelectionCheck(event), 60);
});

document.addEventListener("keyup", (event: KeyboardEvent) => {
  if (isToolbarActiveAndFocused()) return;
  if (
    event.key === "Shift" ||
    event.key === "Control" ||
    event.key === "Alt" ||
    event.key.startsWith("Arrow")
  ) {
    setTimeout(handleSelectionCheck, 60);
  }
});

// Listen for messages from Popup / Dashboard
if (typeof chrome !== "undefined" && chrome.runtime?.onMessage) {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "DELETE_HIGHLIGHT" && message.payload?.id) {
      removeHighlightFromDom(message.payload.id);
    }
    if (message.type === "SCROLL_TO_HIGHLIGHT" && message.payload?.id) {
      const targetId = message.payload.id;
      const targetElement = document.querySelector(`mark[data-pagegist-id="${targetId}"]`) as HTMLElement;
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: "smooth", block: "center" });
        targetElement.style.transition = "outline 0.3s ease";
        targetElement.style.outline = "3px solid #3b82f6";
        targetElement.style.outlineOffset = "2px";
        setTimeout(() => {
          targetElement.style.outline = "none";
        }, 2000);
      }
    }
    if (message.type === "EXTRACT_CONTENT") {
      try {
        const result = extractPageContent();
        sendResponse(result);
      } catch (err) {
        console.error("[PageGist] Extraction failed", err);
        sendResponse(null);
      }
      return false; // synchronous response
    }
  });
}
