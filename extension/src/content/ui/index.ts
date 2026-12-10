import { AnnotationColor } from "../../types/annotation";

export interface ToolbarPosition {
  top: number;
  left: number;
}

export interface ToolbarCallbacks {
  onSave: (color: AnnotationColor, note?: string) => void;
  onClose: () => void;
}

export interface HighlightMenuOptions {
  currentNote?: string;
  autoOpenNote?: boolean;
  onDelete: () => void;
  onSaveNote: (note: string) => void;
}

let hostElement: HTMLElement | null = null;
let shadowRoot: ShadowRoot | null = null;

function makeDraggable(containerEl: HTMLElement, hostEl: HTMLElement): void {
  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let initialLeft = 0;
  let initialTop = 0;

  const onMouseDown = (e: MouseEvent) => {
    const target = e.target as HTMLElement;
    // Don't drag if clicking interactive buttons, textareas, or inputs
    if (
      target.closest("button") ||
      target.closest("input") ||
      target.closest("textarea")
    )
      return;

    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;

    const currentLeftStr = hostEl.style.left.replace("px", "");
    const currentTopStr = hostEl.style.top.replace("px", "");
    initialLeft = parseFloat(currentLeftStr) || 0;
    initialTop = parseFloat(currentTopStr) || 0;

    containerEl.style.cursor = "grabbing";
    e.preventDefault();
    e.stopPropagation();

    const onMouseMove = (moveEvent: MouseEvent) => {
      if (!isDragging) return;
      moveEvent.preventDefault();
      moveEvent.stopPropagation();

      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;

      hostEl.style.left = `${initialLeft + deltaX}px`;
      hostEl.style.top = `${initialTop + deltaY}px`;
    };

    const onMouseUp = (upEvent: MouseEvent) => {
      upEvent.preventDefault();
      upEvent.stopPropagation();
      isDragging = false;
      containerEl.style.cursor = "grab";
      document.removeEventListener("mousemove", onMouseMove, true);
      document.removeEventListener("mouseup", onMouseUp, true);
    };

    document.addEventListener("mousemove", onMouseMove, true);
    document.addEventListener("mouseup", onMouseUp, true);
  };

  containerEl.addEventListener("mousedown", onMouseDown);
}

export function injectFloatingToolbar(
  rect: DOMRect,
  callbacks: ToolbarCallbacks,
): HTMLElement {
  removeFloatingToolbar();

  const scrollY =
    window.scrollY ||
    window.pageYOffset ||
    document.documentElement.scrollTop ||
    0;
  const scrollX =
    window.scrollX ||
    window.pageXOffset ||
    document.documentElement.scrollLeft ||
    0;

  let top = rect.top + scrollY - 56;
  if (top < scrollY + 10) {
    top = rect.bottom + scrollY + 10;
  }
  if (top < 10) top = 10;

  let left = rect.left + scrollX + rect.width / 2 - 160;
  if (left < 10) left = 10;
  if (left + 330 > window.innerWidth + scrollX) {
    left = window.innerWidth + scrollX - 340;
  }

  hostElement = document.createElement("div");
  hostElement.id = "pagegist-toolbar-host";
  hostElement.style.position = "absolute";
  hostElement.style.top = `${top}px`;
  hostElement.style.left = `${left}px`;
  hostElement.style.zIndex = "2147483647";
  hostElement.style.pointerEvents = "auto";

  shadowRoot = hostElement.attachShadow({ mode: "open" });

  const style = document.createElement("style");
  style.textContent = `
    * {
      box-sizing: border-box;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
      font-weight: 400 !important;
      margin: 0;
      padding: 0;
    }
    .toolbar-container {
      position: relative;
      background-color: #09090b;
      color: #f4f4f5;
      border: 1px solid #27272a;
      border-radius: 12px;
      padding: 6px 10px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5);
      animation: fadeIn 0.15s ease-out;
      pointer-events: auto;
      cursor: grab;
      user-select: none;
    }
    .toolbar-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .drag-handle {
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: grab;
      padding: 2px 4px;
      color: #71717a;
      border-radius: 4px;
      transition: color 0.15s ease, background-color 0.15s ease;
    }
    .drag-handle:hover {
      color: #f4f4f5;
      background-color: #27272a;
    }
    .color-picker {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .color-btn {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      border: 2px solid transparent;
      cursor: pointer;
      transition: transform 0.1s ease, border-color 0.1s ease;
    }
    .color-btn:hover {
      transform: scale(1.15);
    }
    .color-btn.active {
      border-color: #ffffff;
    }
    .yellow { background-color: #facc15; }
    .green { background-color: #4ade80; }
    .blue { background-color: #60a5fa; }
    .pink { background-color: #f472b6; }
    .orange { background-color: #f97316; }
    .divider {
      width: 1px;
      height: 18px;
      background-color: #27272a;
    }
    .btn {
      background-color: #2563eb;
      color: #ffffff;
      border: none;
      border-radius: 6px;
      padding: 4px 10px;
      font-size: 12px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 4px;
      transition: background-color 0.15s ease;
    }
    .btn:hover {
      background-color: #1d4ed8;
    }
    .secondary-btn {
      background-color: #18181b;
      color: #a1a1aa;
      border: 1px solid #27272a;
      border-radius: 6px;
      padding: 4px 8px;
      font-size: 11px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 4px;
      transition: all 0.15s ease;
    }
    .secondary-btn:hover, .secondary-btn.active {
      color: #ffffff;
      border-color: #3f3f46;
      background-color: #27272a;
    }
    .close-btn {
      background: none;
      border: none;
      color: #71717a;
      font-size: 14px;
      cursor: pointer;
      padding: 2px 4px;
      border-radius: 4px;
    }
    .close-btn:hover {
      color: #f4f4f5;
    }
    .note-input-container {
      display: none;
      width: 100%;
      padding-top: 4px;
    }
    .note-input-container.open {
      display: flex;
    }
    .note-input {
      width: 100%;
      background-color: #18181b;
      border: 1px solid #27272a;
      border-radius: 6px;
      padding: 5px 8px;
      color: #ffffff;
      font-size: 11px;
      outline: none;
    }
    .note-input:focus {
      border-color: #2563eb;
    }
  `;

  let selectedColor: AnnotationColor = "yellow";
  let isNoteOpen = false;

  const wrapper = document.createElement("div");
  wrapper.className = "toolbar-container";
  wrapper.innerHTML = `
    <div class="toolbar-row">
      <div class="drag-handle" title="Drag to move toolbar">
        <svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor">
          <circle cx="2.5" cy="2.5" r="1.2"/>
          <circle cx="7.5" cy="2.5" r="1.2"/>
          <circle cx="2.5" cy="7" r="1.2"/>
          <circle cx="7.5" cy="7" r="1.2"/>
          <circle cx="2.5" cy="11.5" r="1.2"/>
          <circle cx="7.5" cy="11.5" r="1.2"/>
        </svg>
      </div>
      <div class="divider"></div>
      <div class="color-picker">
        <button class="color-btn yellow active" data-color="yellow" title="Yellow"></button>
        <button class="color-btn green" data-color="green" title="Green"></button>
        <button class="color-btn blue" data-color="blue" title="Blue"></button>
        <button class="color-btn pink" data-color="pink" title="Pink"></button>
        <button class="color-btn orange" data-color="orange" title="Orange"></button>
      </div>
      <div class="divider"></div>
      <button class="secondary-btn" id="pagegist-toggle-note-btn" title="Add Note">
        <span>📝 Note</span>
      </button>
      <button class="btn" id="pagegist-save-btn">
        <span>Highlight</span>
      </button>
      <button class="close-btn" id="pagegist-close-btn" title="Dismiss">✕</button>
    </div>
    <div class="note-input-container" id="pagegist-note-container">
      <input type="text" class="note-input" id="pagegist-note-input" placeholder="Type an optional note..." />
    </div>
  `;

  shadowRoot.appendChild(style);
  shadowRoot.appendChild(wrapper);

  (document.documentElement || document.body).appendChild(hostElement);

  // Enable dragging
  makeDraggable(wrapper, hostElement);

  const colorBtns = wrapper.querySelectorAll<HTMLButtonElement>(".color-btn");
  colorBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      colorBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      selectedColor =
        (btn.getAttribute("data-color") as AnnotationColor) || "yellow";
    });
  });

  const noteToggleBtn = wrapper.querySelector<HTMLButtonElement>(
    "#pagegist-toggle-note-btn",
  );
  const noteContainer = wrapper.querySelector<HTMLDivElement>(
    "#pagegist-note-container",
  );
  const noteInput = wrapper.querySelector<HTMLInputElement>(
    "#pagegist-note-input",
  );

  if (noteToggleBtn && noteContainer && noteInput) {
    const stopKeyProp = (e: Event) => e.stopPropagation();
    noteInput.addEventListener("keydown", stopKeyProp);
    noteInput.addEventListener("keyup", stopKeyProp);
    noteInput.addEventListener("keypress", stopKeyProp);

    noteToggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      isNoteOpen = !isNoteOpen;
      if (isNoteOpen) {
        noteContainer.classList.add("open");
        noteToggleBtn.classList.add("active");
        setTimeout(() => noteInput.focus(), 50);
      } else {
        noteContainer.classList.remove("open");
        noteToggleBtn.classList.remove("active");
      }
    });
  }

  const saveBtn =
    wrapper.querySelector<HTMLButtonElement>("#pagegist-save-btn");
  if (saveBtn) {
    saveBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const noteVal = noteInput ? noteInput.value.trim() : "";
      callbacks.onSave(selectedColor, noteVal || undefined);
      removeFloatingToolbar();
    });
  }

  const closeBtn =
    wrapper.querySelector<HTMLButtonElement>("#pagegist-close-btn");
  if (closeBtn) {
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      callbacks.onClose();
      removeFloatingToolbar();
    });
  }

  return hostElement;
}

export function injectHighlightMenu(
  rect: DOMRect,
  options: HighlightMenuOptions,
): HTMLElement {
  removeFloatingToolbar();

  const scrollY =
    window.scrollY ||
    window.pageYOffset ||
    document.documentElement.scrollTop ||
    0;
  const scrollX =
    window.scrollX ||
    window.pageXOffset ||
    document.documentElement.scrollLeft ||
    0;

  let top = rect.top + scrollY - 50;
  if (top < scrollY + 10) {
    top = rect.bottom + scrollY + 8;
  }
  if (top < 10) top = 10;

  let left = rect.left + scrollX + rect.width / 2 - 100;
  if (left < 10) left = 10;

  hostElement = document.createElement("div");
  hostElement.id = "pagegist-toolbar-host";
  hostElement.style.position = "absolute";
  hostElement.style.top = `${top}px`;
  hostElement.style.left = `${left}px`;
  hostElement.style.zIndex = "2147483647";
  hostElement.style.pointerEvents = "auto";

  shadowRoot = hostElement.attachShadow({ mode: "open" });

  const style = document.createElement("style");
  style.textContent = `
    * {
      box-sizing: border-box;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
      font-weight: 400 !important;
      margin: 0;
      padding: 0;
    }
    .menu-container {
      position: relative;
      background-color: #09090b;
      color: #f4f4f5;
      border: 1px solid #27272a;
      border-radius: 12px;
      padding: 6px 10px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
      animation: fadeIn 0.15s ease-out;
      cursor: grab;
      user-select: none;
      min-width: 180px;
    }
    .menu-row {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .drag-handle {
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: grab;
      padding: 2px;
      color: #71717a;
    }
    .btn {
      background-color: #27272a;
      color: #f4f4f5;
      border: 1px solid #3f3f46;
      border-radius: 6px;
      padding: 4px 8px;
      font-size: 11px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 4px;
      transition: background-color 0.15s ease;
    }
    .btn:hover, .btn.active {
      background-color: #3f3f46;
    }
    .delete-btn {
      background-color: #ef4444;
      color: #ffffff;
      border: none;
      border-radius: 6px;
      padding: 4px 8px;
      font-size: 11px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 4px;
      transition: background-color 0.15s ease;
    }
    .delete-btn:hover {
      background-color: #dc2626;
    }
    .close-btn {
      background: none;
      border: none;
      color: #71717a;
      font-size: 13px;
      cursor: pointer;
      padding: 2px 4px;
      border-radius: 4px;
    }
    .close-btn:hover {
      color: #f4f4f5;
    }
    .edit-note-box {
      display: none;
      flex-direction: column;
      gap: 6px;
      padding-top: 4px;
      border-t: 1px solid #27272a;
    }
    .edit-note-box.open {
      display: flex;
    }
    .note-textarea {
      width: 100%;
      min-height: 50px;
      background-color: #18181b;
      border: 1px solid #27272a;
      border-radius: 6px;
      padding: 6px 8px;
      color: #ffffff;
      font-size: 11px;
      resize: vertical;
      outline: none;
    }
    .note-textarea:focus {
      border-color: #2563eb;
    }
    .clear-note-btn {
      align-self: flex-end;
      background-color: transparent;
      color: #a1a1aa;
      border: 1px solid #3f3f46;
      border-radius: 6px;
      padding: 3px 8px;
      font-size: 11px;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .clear-note-btn:hover {
      color: #f4f4f5;
      background-color: #3f3f46;
    }
    .save-note-btn {
      align-self: flex-end;
      background-color: #2563eb;
      color: #ffffff;
      border: none;
      border-radius: 6px;
      padding: 3px 8px;
      font-size: 11px;
      cursor: pointer;
    }
    .save-note-btn:hover {
      background-color: #1d4ed8;
    }
  `;

  let isNoteEditorOpen = options.autoOpenNote ?? false;

  const wrapper = document.createElement("div");
  wrapper.className = "menu-container";
  wrapper.innerHTML = `
    <div class="menu-row">
      <div class="drag-handle" title="Drag to move menu">
        <svg width="8" height="12" viewBox="0 0 8 12" fill="currentColor">
          <circle cx="2" cy="2" r="1"/>
          <circle cx="6" cy="2" r="1"/>
          <circle cx="2" cy="6" r="1"/>
          <circle cx="6" cy="6" r="1"/>
          <circle cx="2" cy="10" r="1"/>
          <circle cx="6" cy="10" r="1"/>
        </svg>
      </div>
      <button class="btn" id="pagegist-edit-note-btn">
        <span>📝 Note</span>
      </button>
      <button class="delete-btn" id="pagegist-delete-highlight-btn">
        <span>🗑 Delete</span>
      </button>
      <button class="close-btn" id="pagegist-close-menu-btn" title="Dismiss">✕</button>
    </div>
    <div class="edit-note-box" id="pagegist-note-editor">
      <textarea class="note-textarea" id="pagegist-note-textarea" placeholder="Add or edit note...">${
        options.currentNote || ""
      }</textarea>
      <div style="display: flex; justify-content: flex-end; gap: 6px;">
        <button class="clear-note-btn" id="pagegist-clear-note-btn">Clear Note</button>
        <button class="save-note-btn" id="pagegist-save-note-btn">Save Note</button>
      </div>
    </div>
  `;

  shadowRoot.appendChild(style);
  shadowRoot.appendChild(wrapper);

  (document.documentElement || document.body).appendChild(hostElement);

  // Enable dragging
  makeDraggable(wrapper, hostElement);

  const editNoteBtn = wrapper.querySelector<HTMLButtonElement>(
    "#pagegist-edit-note-btn",
  );
  const noteEditorBox = wrapper.querySelector<HTMLDivElement>(
    "#pagegist-note-editor",
  );
  const noteTextarea = wrapper.querySelector<HTMLTextAreaElement>(
    "#pagegist-note-textarea",
  );
  const saveNoteBtn = wrapper.querySelector<HTMLButtonElement>(
    "#pagegist-save-note-btn",
  );
  const clearNoteBtn = wrapper.querySelector<HTMLButtonElement>(
    "#pagegist-clear-note-btn",
  );

  if (editNoteBtn && noteEditorBox && noteTextarea && saveNoteBtn && clearNoteBtn) {
    const stopKeyProp = (e: Event) => e.stopPropagation();
    noteTextarea.addEventListener("keydown", stopKeyProp);
    noteTextarea.addEventListener("keyup", stopKeyProp);
    noteTextarea.addEventListener("keypress", stopKeyProp);

    if (isNoteEditorOpen) {
      noteEditorBox.classList.add("open");
      editNoteBtn.classList.add("active");
      setTimeout(() => noteTextarea.focus(), 50);
    }

    editNoteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      isNoteEditorOpen = !isNoteEditorOpen;
      if (isNoteEditorOpen) {
        noteEditorBox.classList.add("open");
        editNoteBtn.classList.add("active");
        setTimeout(() => noteTextarea.focus(), 50);
      } else {
        noteEditorBox.classList.remove("open");
        editNoteBtn.classList.remove("active");
      }
    });

    saveNoteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const updatedNote = noteTextarea.value.trim();
      options.onSaveNote(updatedNote);
      removeFloatingToolbar();
    });

    clearNoteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      noteTextarea.value = "";
      options.onSaveNote(""); // Saving an empty string effectively removes the note
      removeFloatingToolbar();
    });
  }

  const deleteBtn = wrapper.querySelector<HTMLButtonElement>(
    "#pagegist-delete-highlight-btn",
  );
  if (deleteBtn) {
    deleteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      options.onDelete();
      removeFloatingToolbar();
    });
  }

  const closeBtn = wrapper.querySelector<HTMLButtonElement>(
    "#pagegist-close-menu-btn",
  );
  if (closeBtn) {
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      removeFloatingToolbar();
    });
  }

  return hostElement;
}

export function isToolbarActiveAndFocused(): boolean {
  if (!hostElement) return false;
  if (
    document.activeElement === hostElement ||
    hostElement.contains(document.activeElement)
  ) {
    return true;
  }
  if (shadowRoot && shadowRoot.activeElement) {
    return true;
  }
  return false;
}

export function removeFloatingToolbar(): void {
  if (hostElement && hostElement.parentNode) {
    hostElement.parentNode.removeChild(hostElement);
  }
  hostElement = null;
  shadowRoot = null;
}
