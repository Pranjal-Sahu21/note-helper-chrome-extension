# PageGist

> **Highlight, annotate, read cleanly, and generate AI summaries on any webpage — all in one lightweight browser extension.**

PageGist is a privacy-first Chrome/Chromium extension (Manifest V3) paired with a lightweight Express + Groq AI backend. Save highlights with persistent DOM anchors, attach contextual or standalone notes, read clutter-free articles in Reader Mode, generate structured AI summaries, and explore your reading history in a visual Knowledge Dashboard.

---

## Table of Contents

- [Features](#features)
- [UI Showcase](#ui-showcase)
- [Quick Start — Install from GitHub Releases](#quick-start--install-from-github-releases)
- [How to Use PageGist](#how-to-use-pagegist)
- [Architecture & Tech Stack](#architecture--tech-stack)
- [Repository Structure](#repository-structure)
- [Local Development Setup](#local-development-setup)
- [Testing & Verification](#testing--verification)
- [Roadmap](#roadmap)

---

## Features

- **In-Page Text Highlighting & Draggable Toolbar**: Select any text on a webpage to open a draggable floating toolbar with 5 highlight colors (`yellow`, `green`, `blue`, `pink`, `orange`). Click any existing highlight to change or delete/unwrap it cleanly from the DOM.
- **Persistent DOM Anchors & Jump-to-Highlight**: Highlights automatically re-anchor when you revisit or refresh a page. Clicking a saved highlight in the popup or visiting a `#wm_hl=...` link from the Dashboard scrolls directly to that highlight on the page.
- **Contextual & Standalone Notes**: Attach notes directly to any highlight (marked by an in-page pencil indicator badge for quick viewing/editing) or save standalone page notes from the extension popup.
- **Reader Mode**: Extracts clean article content using `@mozilla/readability` (with a body-text fallback) and renders formatted headings, paragraphs, lists, and code blocks without ads or sidebars.
- **AI Summaries (4 Modes)**: Powered by Groq (`openai/gpt-oss-20b`) via the hosted Express API (`https://note-helper-chrome-extension.onrender.com`), rendered in rich Markdown:
  - **Quick** — Concise 2–3 sentence overview
  - **Detailed** — Comprehensive breakdown with headings and bullet points
  - **Study** — Core concepts, definitions, and key facts for learning
  - **Simple** — Easy-to-understand explanation
- **Audio Summaries (Phase 9 — `en-IN-NeerjaNeural`)**:
  - **Popup & Dashboard MP3 Playback**: Listen to any AI summary (or the current page article from the Popup) in a single natural neural voice (`en-IN-NeerjaNeural`) via Microsoft Edge Neural TTS (`POST /api/audio/synthesize`), with cached playback, **Play / Pause / Resume / Stop**, **`-10s` / `+10s` skip**, **seek scrubber**, and an animated **`SpeedSelector`** slide-out menu (`0.75x`–`2x`).
  - **Auto-Maximize Reading View & Floating Controls**: Clicking play on a summary in the Dashboard smoothly maximizes it into the full-screen reader and slides up a floating audio player bar; stopping playback smoothly slides it out and minimizes the view back to the card.
  - **Clean Speech Sanitization**: Automatically strips Markdown tables (`|`, `---`), horizontal rules, arrows, HTML tags, and emojis while adding natural sentence pauses for headings, bullets, and quotes.
  - **Bundled `.zip` Exports (`.md` + `.mp3`)**: Downloading a **single summary**, a **route** (with summaries), or a **whole website** (with summaries) creates a `.zip` containing the Markdown export plus separate `.mp3` audio files, with a live top-right **Export Progress Toast** and duplicate-click protection.
- **Knowledge Dashboard & Profile Analytics**:
  - **Profile Tab (Default)**: Displays 4 stat cards (*Total Sites*, *Highlights*, *Notes*, *AI Summaries*), 4 interactive **Chart.js** visualizations (*Items by Type*, *Activity by Site*, *7-Day Activity Over Time*, *Summary Modes Used* — clicking chart elements jumps straight to those filtered items), and a clickable **Sites Breakdown** table.
  - **Real-Time Sync Across Tabs**: Listens to `chrome.storage.onChanged` so highlights, notes, and summaries created in any tab appear immediately in the open Dashboard.
  - **One-Click Cloud Sync & Per-Browser Isolation**: Sync local highlights, notes, and summaries to PostgreSQL via the **Sync** button (`POST /api/sync`) with automatic deduplication. Each browser profile generates an anonymous persistent UUID (`pagegist_client_id`, sent via `x-client-id`) to scope its stored items.
  - **Per-Site & Per-Route Organization**: Sticky left site card showing the domain, total items, and all saved page titles, paired with per-route sections on the right (clickable route links, per-route item counts, and automatic hiding of root `/` headers).
  - **Downloadable & Copyable Markdown Exports**:
    - **Per-Site Export & Copy**: Download all items for a website as `<domain>-pagegist.md` or copy them straight to your clipboard from the sticky site card (scoped to the active tab).
    - **Per-Route Export & Copy**: Download or copy Markdown for a single route directly from its route header bar.
  - **Instant Search Dropdown**: Expandable header search bar that searches across text, notes, titles, URLs, highlight colors, summary modes, and `DD/MM/YYYY` dates from any tab without altering the current view—clicking a result jumps and highlights the exact card.
  - **Safety Confirmation Modal, Collapsible Views & Full-Screen Summary Reader**: Confirmation dialogs before deleting items or downloading Markdown exports, **Read Full Summary / Show Less** and **Show More / Show Less** toggles, plus a distraction-free **Full Screen** reader mode (with Copy, Download, Visit, and `Esc` exit) that automatically appears on very long summaries.
- **Configurable Backend API URL**: Set a custom backend endpoint in the extension **Options** page (validated to `https://` or `http://localhost` / `http://127.0.0.1` for local development) with persistent storage in `chrome.storage.local`.

---

## UI Showcase

![PageGist Profile Dashboard](extension/public/ui-photo.png)
![Summaries and All items Dashboard](extension/public/summary-and-all-photo.png)

---

## Quick Start — Install from GitHub Releases

You can install PageGist for free on **Google Chrome**, **Brave**, **Microsoft Edge**, or any Chromium-based browser in under a minute—no coding or local server required:

1. Go to the [**Releases** page](https://github.com/Pranjal-Sahu21/note-helper-chrome-extension/releases/latest).
2. Under **Assets**, download **`pagegist-v0.2.2.zip`**.
3. **Unzip** the downloaded `.zip` file into a folder on your computer (keep this folder—do not delete it after loading).
4. Open your browser's extensions page:
   - **Chrome**: `chrome://extensions`
   - **Brave**: `brave://extensions`
   - **Edge**: `edge://extensions`
5. Enable **Developer mode** (toggle in the top-right corner).
6. Click **Load unpacked** and select the unzipped folder containing `manifest.json`.
7. Pin **PageGist** to your browser toolbar from the Extensions puzzle icon.

> **Note on AI Summaries**: The release build connects to the hosted backend at `https://note-helper-chrome-extension.onrender.com`. Because it runs on Render's free tier, the very first summary request after 15 minutes of inactivity may take ~30–50 seconds while the server wakes up. Highlighting, notes, Reader Mode, and the Dashboard work 100% offline.

---

## How to Use PageGist

### 1. Highlight Text & Attach Notes on Any Page
1. Open any article or documentation page.
2. Select a sentence or paragraph with your mouse—a floating toolbar appears near your selection.
3. Click a **color** (`yellow`, `green`, `blue`, `pink`, `orange`) to highlight the text.
4. Click the **Note** icon on a highlight to attach a contextual note, or click a highlight again to change its color or delete it.

### 2. Generate an AI Summary
1. Click the **PageGist** icon in your browser toolbar.
2. Click **Summarize Page**.
3. Choose a mode: **Quick**, **Detailed**, **Study**, or **Simple**.
4. Click **Generate**. The formatted summary opens immediately and is saved to your local storage for that page.

### 3. Use Reader Mode & Standalone Notes
- **Reader Mode**: Click **Reader Mode** at the bottom-left of the popup to view a clean, distraction-free version of the current article with formatted headings and code blocks.
- **Standalone Note**: Click **Note** in the popup to save a general note tied to the current webpage.

### 4. Explore the Knowledge Dashboard
1. Click **Open Dashboard** at the bottom-right of the popup.
2. **Profile Tab**: View your total sites, highlights, notes, and AI summaries, interact with the charts (clicking a chart slice or bar jumps to those filtered items), or click any row in the **Sites Breakdown** table.
3. **All / Highlights / Notes / Summaries Tabs**: Browse items organized by website and route. Use the sticky left card to **Export as Markdown**, **Copy as Markdown**, or **Visit Site**, or use the route header buttons to export/copy a single route.
4. **Instant Search**: Click the **Search** icon in the top-right header, type any keyword or date (`DD/MM/YYYY`), and click any result in the dropdown to jump straight to that item.

---

## Architecture & Tech Stack

```text
Chrome Extension (Manifest V3)
  ├── Popup, Dashboard & Options UI (React 18, TypeScript, Tailwind CSS)
  ├── Data Visualizations (Chart.js, react-chartjs-2)
  ├── Markdown & Reader Mode (@mozilla/readability, react-markdown, remark-gfm)
  ├── Content Script (Selection, Multi-Node Highlighting, DOM Anchoring)
  ├── Background Service Worker (Tab & Messaging Coordination)
  └── Local Persistence & Identity (chrome.storage.local, anonymous clientId UUID)
        │
        ▼ (HTTPS REST API — AI Summaries, Annotations & /api/sync)
Node.js Express Backend
  ├── Layered Architecture (Routes -> Controllers -> Validators -> Services)
  ├── Security & Reliability (Zod, Helmet, Restricted CORS, Rate Limiting, Timeouts)
  ├── Structured Logging (Pino + pino-http with x-request-id correlation & redaction)
  ├── Persistence (PostgreSQL + Prisma ORM with in-memory fallback)
  ├── Audio Synthesis (msedge-tts — en-IN-NeerjaNeural MP3 via POST /api/audio/synthesize)
  └── LLM Inference (Groq SDK — openai/gpt-oss-20b)
```

---

## Repository Structure

```text
note-helper-chrome-extension/
├── .github/workflows/ci.yml   # GitHub Actions CI (backend & extension build/test)
├── extension/                 # Chrome Extension (MV3 + React + Vite)
│   ├── public/                # manifest.json & custom light-theme SVG/PNG icons
│   ├── src/
│   │   ├── background/        # MV3 service worker
│   │   ├── components/        # Reusable UI components (MarkdownRenderer)
│   │   ├── config/            # API endpoint & storage key constants
│   │   ├── content/           # Selection, highlighting, extraction, anchoring
│   │   ├── dashboard/         # Knowledge Dashboard, Profile analytics & Sync UI
│   │   ├── lib/               # Standardized API client, URL validation, utilities
│   │   ├── messaging/         # Typed extension messaging
│   │   ├── options/           # Extension settings page (API URL & theme)
│   │   ├── popup/             # Toolbar popup UI
│   │   ├── storage/           # chrome.storage.local stores, StorageError, clientId
│   │   ├── styles/            # Tailwind & DM Sans global styles
│   │   └── types/             # TypeScript interfaces
│   └── tests/                 # Vitest unit tests (anchoring, API, storage, selection)
├── backend/                   # Express + TypeScript REST API
│   ├── prisma/                # PostgreSQL Prisma schema (Website, Annotation, Note, Summary)
│   ├── src/
│   │   ├── ai/llm/            # Groq SDK integration (timeouts & retries)
│   │   ├── config/            # Zod env validation & restricted CORS policy
│   │   ├── controllers/       # Request/response handlers
│   │   ├── db/                # Prisma client & Website repository
│   │   ├── middleware/        # Error, 404, rate-limit, timeout, Pino HTTP logger
│   │   ├── routes/            # /api/health, /api/summaries, /api/annotations, /api/sync, /api/audio
│   │   ├── services/          # Business logic (Prisma + in-memory fallback)
│   │   ├── utils/             # AppError, clientId extractor, Pino logger, URL helpers
│   │   └── validators/        # Zod request schemas
│   └── tests/                 # Vitest + Supertest unit & HTTP integration tests
├── docs/                      # Architecture specs & development roadmap
└── package.json               # Monorepo NPM Workspaces configuration
```

---

## Local Development Setup

### Prerequisites
- **Node.js** v18.0.0 or later
- **npm** v9.0.0 or later
- **Google Chrome** (or Brave / Edge)

### 1. Install Dependencies
From the repository root:
```bash
npm install
```

### 2. Configure Backend Environment
Create `backend/.env` (see `backend/.env.example`) and add your [Groq API key](https://console.groq.com/keys) (and optionally a PostgreSQL `DATABASE_URL`; if omitted, the backend uses its in-memory store):
```env
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:5173
GROQ_API_KEY=gsk_your_groq_api_key_here
DATABASE_URL=postgresql://user:password@host:5432/neondb?sslmode=require
```

If `DATABASE_URL` is configured, push the Prisma schema:
```bash
npx --workspace backend prisma db push
```

### 3. Run Locally
Start the backend server:
```bash
npm run dev:backend
```
Build the Chrome Extension bundle:
```bash
npm run build:extension
```
Then load `extension/dist` in `chrome://extensions` via **Load unpacked**. *(To point the extension at your local backend, open the extension's **Options** page and set **Backend API URL** to `http://localhost:5000/api`.)*

---

## Testing & Verification

Run all unit and integration tests across both workspaces (31 extension tests + 25 backend unit & HTTP integration tests):
```bash
npm test
```

Build both `extension` and `backend` for production:
```bash
npm run build
```

Run ESLint:
```bash
npm run lint
```

Every push and pull request to `main` also runs these build and test checks automatically via [GitHub Actions CI](.github/workflows/ci.yml).

---

## Roadmap

- **Phases 1–9 (Completed)**: MV3 Foundation, Text Selection, Multi-Node Highlight Engine, Persistent DOM Anchors, Contextual & Standalone Notes, Knowledge Dashboard & Profile Analytics, Readability Content Extraction, Groq AI Summaries, and Neural Audio Summaries (`en-IN-NeerjaNeural` MP3 playback + `.zip` exports).
- **Database & Reliability Enhancements (Completed)**: PostgreSQL + Prisma persistence with `/api/sync`, anonymous per-browser `clientId` scoping, rate limiting, request timeouts, restricted CORS, structured Pino logging, standardized API config, transient DB fallback (`P1001`/`P1002`), and GitHub Actions CI.
- **Phase 10 — Semantic Search**: Vector embeddings & `pgvector` similarity search.
- **Phase 11 — Ask My Notes**: Conversational Q&A (RAG) over saved annotations.
- **Phase 12 — Study Mode**: AI-generated flashcards and interactive quizzes.
- **Phase 13 — Podcast Mode**: Two-speaker conversational audio summaries.
- **Phase 14 — Multi-Device Cloud Sync**: Optional authenticated user accounts for cross-device synchronization.
