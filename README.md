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
- **Knowledge Dashboard & Profile Analytics**:
  - **Profile Tab (Default)**: Displays 4 stat cards (*Total Sites*, *Highlights*, *Notes*, *AI Summaries*), 4 interactive **Chart.js** visualizations (*Items by Type*, *Activity by Site*, *7-Day Activity Over Time*, *Summary Modes Used* — clicking chart elements jumps straight to those filtered items), and a clickable **Sites Breakdown** table.
  - **Per-Site & Per-Route Organization**: Sticky left site card showing the domain, total items, and all saved page titles, paired with per-route sections on the right (clickable route links, per-route item counts, and automatic hiding of root `/` headers).
  - **Downloadable & Copyable Markdown Exports**:
    - **Per-Site Export & Copy**: Download all items for a website as `<domain>-pagegist.md` or copy them straight to your clipboard from the sticky site card (scoped to the active tab).
    - **Per-Route Export & Copy**: Download or copy Markdown for a single route directly from its route header bar.
  - **Instant Search Dropdown**: Expandable header search bar that searches across text, notes, titles, URLs, highlight colors, summary modes, and `DD/MM/YYYY` dates from any tab without altering the current view—clicking a result jumps and highlights the exact card.
  - **Safety Confirmation Modal, Collapsible Views & Full-Screen Summary Reader**: Confirmation dialogs before deleting items or downloading Markdown exports, **Read Full Summary / Show Less** and **Show More / Show Less** toggles, plus a distraction-free **Full Screen** reader mode (with Copy, Download, Visit, and `Esc` exit) that automatically appears on very long summaries.

---

## UI Showcase

![PageGist Profile Dashboard](extension/public/ui-photo.png)
![Summaries and All items Dashboard](extension/public/summary-and-all-photo.png)

---

## Quick Start — Install from GitHub Releases

You can install PageGist for free on **Google Chrome**, **Brave**, **Microsoft Edge**, or any Chromium-based browser in under a minute—no coding or local server required:

1. Go to the [**Releases** page](https://github.com/Pranjal-Sahu21/note-helper-chrome-extension/releases/latest).
2. Under **Assets**, download **`pagegist-v0.1.1.zip`**.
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
  └── Local Persistence (chrome.storage.local)
        │
        ▼ (HTTPS REST API — AI Summaries)
Node.js Express Backend
  ├── Layered Architecture (Routes -> Controllers -> Validators -> Services)
  ├── Validation, Security & Logging (Zod, Helmet, Cors, Pino)
  └── LLM Inference (Groq SDK — openai/gpt-oss-20b)
```

---

## Repository Structure

```text
note-helper-chrome-extension/
├── extension/                 # Chrome Extension (MV3 + React + Vite)
│   ├── public/                # manifest.json & custom light-theme SVG/PNG icons
│   ├── src/
│   │   ├── background/        # MV3 service worker
│   │   ├── components/        # Reusable UI components (MarkdownRenderer)
│   │   ├── config/            # API endpoint & storage key constants
│   │   ├── content/           # Selection, highlighting, extraction, anchoring
│   │   ├── dashboard/         # Knowledge Dashboard & Profile analytics
│   │   ├── lib/               # Utilities (HTML-to-Markdown, DD/MM/YYYY dates)
│   │   ├── messaging/         # Typed extension messaging
│   │   ├── options/           # Extension settings page
│   │   ├── popup/             # Toolbar popup UI
│   │   ├── storage/           # chrome.storage.local stores
│   │   ├── styles/            # Tailwind & DM Sans global styles
│   │   └── types/             # TypeScript interfaces
│   └── tests/                 # Vitest unit tests
├── backend/                   # Express + TypeScript REST API
│   ├── prisma/                # Prisma schema (optional future PostgreSQL sync)
│   ├── src/
│   │   ├── ai/llm/            # Groq SDK integration
│   │   ├── config/            # Zod environment validation
│   │   ├── controllers/       # Request/response handlers
│   │   ├── middleware/        # Error, 404, and request logging middlewares
│   │   ├── routes/            # /api/health, /api/summaries, /api/annotations, /api/audio
│   │   ├── services/          # Business logic
│   │   ├── utils/             # URL normalization helpers
│   │   └── validators/        # Zod request schemas
│   └── tests/                 # Vitest + Supertest API tests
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
Create `backend/.env` (see `backend/.env.example`) and add your [Groq API key](https://console.groq.com/keys):
```env
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:5173
GROQ_API_KEY=gsk_your_groq_api_key_here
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
Then load `extension/dist` in `chrome://extensions` via **Load unpacked**. *(If testing against your local backend, set `DEFAULT_API_URL` in `extension/src/config/constants.ts` and `extension/src/popup/App.tsx` to `http://localhost:5000`.)*

---

## Testing & Verification

Run all unit and API tests across both workspaces:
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

---

## Roadmap

- **Phases 1–8 (Completed)**: MV3 Foundation, Text Selection, Multi-Node Highlight Engine, Persistent DOM Anchors, Contextual & Standalone Notes, Knowledge Dashboard & Profile Analytics, Readability Content Extraction, and Groq AI Summaries.
- **Phase 9 — Audio Summaries**: Text-to-speech playback controls in popup and in-page.
- **Phase 10 — Semantic Search**: Vector embeddings & `pgvector` similarity search.
- **Phase 11 — Ask My Notes**: Conversational Q&A (RAG) over saved annotations.
- **Phase 12 — Study Mode**: AI-generated flashcards and interactive quizzes.
- **Phase 13 — Podcast Mode**: Two-speaker conversational audio summaries.
- **Phase 14 — Cloud Sync**: User accounts and cross-device synchronization.
