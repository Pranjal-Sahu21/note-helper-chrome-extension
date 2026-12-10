# System Architecture — PageGist

## Overview

PageGist is designed as a hybrid extension-first architecture. It prioritizes local offline-first user experience using Chrome extension storage APIs while maintaining a structured REST backend integration path for future AI workflows and cross-device sync.

```text
+-------------------------------------------------------------------+
|                        Chrome Browser                             |
|                                                                   |
|  +------------------+  +------------------+  +-----------------+  |
|  |  React Popup     |  | Options Page     |  | Dashboard Page  |  |
|  +--------+---------+  +--------+---------+  +--------+--------+  |
|           |                     |                     |           |
|           +---------------------+---------------------+           |
|                                 |                                 |
|                                 v                                 |
|                 +---------------+---------------+                 |
|                 |  Background Service Worker    |                 |
|                 +---------------+---------------+                 |
|                                 |                                 |
|                                 v                                 |
|                 +---------------+---------------+                 |
|                 |  Content Script (Webpage)     |                 |
|                 +---------------+---------------+                 |
|                                 |                                 |
|                                 v                                 |
|                 +---------------+---------------+                 |
|                 |  Abstracted Storage Layer     |                 |
|                 |    (chrome.storage.local)     |                 |
|                 +---------------+---------------+                 |
+---------------------------------|---------------------------------+
                                  | (Future Sync)
                                  v
+-------------------------------------------------------------------+
|                     Node.js / Express Backend                     |
|                                                                   |
|  Route -> Controller -> Validator -> Service -> Database / External|
|                                                                   |
|                 +---------------+---------------+                 |
|                 |          Prisma ORM           |                 |
|                 +---------------+---------------+                 |
|                                 |                                 |
|                                 v                                 |
|                 +---------------+---------------+                 |
|                 |          PostgreSQL           |                 |
|                 +-------------------------------+                 |
+-------------------------------------------------------------------+
```

---

## Data Flow Principles

1. **Local First**: Every annotation, highlight, or note creation action operates directly against `chrome.storage.local` via non-blocking asynchronous store modules (`annotationStore`, `noteStore`).
2. **Decoupled API Client**: The extension includes an `api.ts` HTTP client configured via environment variables (`VITE_API_URL`) to interact with the optional Express backend.
3. **Event Driven Messaging**: Standardized typed messages transmit selection events, storage mutation notifications, and page content queries between Chrome extension contexts (Popup $\leftrightarrow$ Background $\leftrightarrow$ Content Scripts).
