import { AnnotationColor } from "../../types/annotation";

export interface ToolbarPosition {
  top: number;
  left: number;
}

export interface ToolbarCallbacks {
  onSave: (color: AnnotationColor, note?: string) => void;
  onClose: () => void;
}

let hostElement: HTMLElement | null = null;
let shadowRoot: ShadowRoot | null = null;

export function injectFloatingToolbar(
  rect: DOMRect,
  callbacks: ToolbarCallbacks
): HTMLElement {
  removeFloatingToolbar();

  const scrollY =
    window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
  const scrollX =
    window.scrollX || window.pageXOffset || document.documentElement.scrollLeft || 0;

  let top = rect.top + scrollY - 52;
  if (top < scrollY + 10) {
    top = rect.bottom + scrollY + 10;
  }
  if (top < 10) top = 10;

  let left = rect.left + scrollX + rect.width / 2 - 135;
  if (left < 10) left = 10;
  if (left + 280 > window.innerWidth + scrollX) {
    left = window.innerWidth + scrollX - 290;
  }

  hostElement = document.createElement("div");
  hostElement.id = "webmind-toolbar-host";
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
      align-items: center;
      gap: 8px;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5);
      animation: fadeIn 0.15s ease-out;
      pointer-events: auto;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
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
  `;

  let selectedColor: AnnotationColor = "yellow";

  const wrapper = document.createElement("div");
  wrapper.className = "toolbar-container";
  wrapper.innerHTML = `
    <div class="color-picker">
      <button class="color-btn yellow active" data-color="yellow" title="Yellow"></button>
      <button class="color-btn green" data-color="green" title="Green"></button>
      <button class="color-btn blue" data-color="blue" title="Blue"></button>
      <button class="color-btn pink" data-color="pink" title="Pink"></button>
      <button class="color-btn orange" data-color="orange" title="Orange"></button>
    </div>
    <div class="divider"></div>
    <button class="btn" id="webmind-save-btn">
      <span>Highlight</span>
    </button>
    <button class="close-btn" id="webmind-close-btn" title="Dismiss">✕</button>
  `;

  shadowRoot.appendChild(style);
  shadowRoot.appendChild(wrapper);

  (document.documentElement || document.body).appendChild(hostElement);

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

  const saveBtn = wrapper.querySelector<HTMLButtonElement>("#webmind-save-btn");
  if (saveBtn) {
    saveBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      callbacks.onSave(selectedColor);
      removeFloatingToolbar();
    });
  }

  const closeBtn = wrapper.querySelector<HTMLButtonElement>("#webmind-close-btn");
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
  onDelete: () => void
): HTMLElement {
  removeFloatingToolbar();

  const scrollY =
    window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
  const scrollX =
    window.scrollX || window.pageXOffset || document.documentElement.scrollLeft || 0;

  let top = rect.top + scrollY - 44;
  if (top < scrollY + 10) {
    top = rect.bottom + scrollY + 8;
  }
  if (top < 10) top = 10;

  let left = rect.left + scrollX + rect.width / 2 - 70;
  if (left < 10) left = 10;

  hostElement = document.createElement("div");
  hostElement.id = "webmind-toolbar-host";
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
      border-radius: 10px;
      padding: 5px 8px;
      display: flex;
      align-items: center;
      gap: 6px;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
      animation: fadeIn 0.15s ease-out;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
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
  `;

  const wrapper = document.createElement("div");
  wrapper.className = "menu-container";
  wrapper.innerHTML = `
    <button class="delete-btn" id="webmind-delete-highlight-btn">
      <span>🗑 Delete Highlight</span>
    </button>
    <button class="close-btn" id="webmind-close-menu-btn" title="Dismiss">✕</button>
  `;

  shadowRoot.appendChild(style);
  shadowRoot.appendChild(wrapper);

  (document.documentElement || document.body).appendChild(hostElement);

  const deleteBtn = wrapper.querySelector<HTMLButtonElement>(
    "#webmind-delete-highlight-btn"
  );
  if (deleteBtn) {
    deleteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      onDelete();
      removeFloatingToolbar();
    });
  }

  const closeBtn = wrapper.querySelector<HTMLButtonElement>(
    "#webmind-close-menu-btn"
  );
  if (closeBtn) {
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      removeFloatingToolbar();
    });
  }

  return hostElement;
}

export function removeFloatingToolbar(): void {
  if (hostElement && hostElement.parentNode) {
    hostElement.parentNode.removeChild(hostElement);
  }
  hostElement = null;
  shadowRoot = null;
}
