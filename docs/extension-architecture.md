# Extension Architecture — PageGist

## Components

The Chrome Extension uses Manifest V3 and consists of 5 main operational execution contexts:

### 1. React Popup (`src/popup/`)

- Renders when the user clicks the PageGist toolbar extension icon.
- Provides quick actions: Summarize current page, Listen to audio, Add quick note, View recent annotations, and Navigate to Dashboard.

### 2. Dashboard Page (`src/dashboard/`)

- Full-page React application opened in a dedicated browser tab.
- Provides central management: Search, filter annotations by type (Highlights, Notes, Summaries), view context, and jump to original webpage source URLs.

### 3. Options Page (`src/options/`)

- Extension configuration settings (Backend API URL, theme preference, sync toggle).

### 4. Background Service Worker (`src/background/service-worker.ts`)

- Event-driven MV3 service worker.
- Manages cross-tab messaging, extension lifecycle events, context menus, and storage sync events.

### 5. Content Script (`src/content/content.ts`)

- Injected into matching web pages (`<all_urls>`).
- Modular design separated into:
  - `selection/`: Text selection listening and range extraction.
  - `highlighting/`: DOM Range rendering and element wrapping.
  - `annotations/`: Anchor calculation and DOM position tracking.
  - `ui/`: In-page floating toolbars and note popovers.

---

## Permissions & Manifest V3

Manifest V3 strictly declares only minimal necessary permissions:

- `storage`: For storing user annotations and preferences locally.
- `activeTab`: For accessing active tab information when opening popup.
- `scripting`: For programmatic injection if required in future phases.

Explicitly avoided unnecessary permissions: `tabs`, `history`, `bookmarks`, `cookies`, `webRequest`.
