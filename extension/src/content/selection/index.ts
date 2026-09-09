export interface SelectionDetails {
  text: string;
  range: Range;
  rect: DOMRect;
}

export function getActiveSelection(mouseEvent?: MouseEvent): SelectionDetails | null {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !selection.rangeCount) {
    return null;
  }

  const text = selection.toString().trim();
  if (!text || text.length < 1) {
    return null;
  }

  const range = selection.getRangeAt(0);
  let rect = range.getBoundingClientRect();

  // Fallback 1: Use getClientRects if getBoundingClientRect returns 0 width/height
  if (rect.width === 0 && rect.height === 0) {
    const clientRects = range.getClientRects();
    if (clientRects.length > 0) {
      rect = clientRects[0];
    }
  }

  // Fallback 2: Use mouse event coordinates if rect is still 0
  if ((rect.width === 0 && rect.height === 0) || (rect.top === 0 && rect.left === 0 && rect.bottom === 0)) {
    if (mouseEvent) {
      rect = new DOMRect(mouseEvent.clientX - 40, mouseEvent.clientY - 20, 80, 24);
    }
  }

  // Ignore selections inside editable inputs or textareas
  const container = range.commonAncestorContainer;
  const element =
    container.nodeType === Node.ELEMENT_NODE
      ? (container as HTMLElement)
      : container.parentElement;

  if (
    element &&
    (element.isContentEditable ||
      element.tagName === "INPUT" ||
      element.tagName === "TEXTAREA")
  ) {
    return null;
  }

  return { text, range, rect };
}

export function getDomPath(node: Node): string {
  const path: string[] = [];
  let current: Node | null = node;

  while (
    current &&
    current !== document.body &&
    current !== document.documentElement
  ) {
    if (current.nodeType === Node.ELEMENT_NODE) {
      const element = current as HTMLElement;
      let selector = element.tagName.toLowerCase();

      if (element.id) {
        selector += `#${element.id}`;
        path.unshift(selector);
        break; // IDs are unique, can stop here
      } else {
        let siblingIndex = 1;
        let sibling = element.previousElementSibling;
        while (sibling) {
          if (sibling.tagName === element.tagName) {
            siblingIndex++;
          }
          sibling = sibling.previousElementSibling;
        }
        selector += `:nth-of-type(${siblingIndex})`;
      }
      path.unshift(selector);
    }
    current = current.parentNode;
  }

  return path.join(" > ") || "body";
}
