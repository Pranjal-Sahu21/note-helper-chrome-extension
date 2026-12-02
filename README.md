# PageGist

> An AI-powered personal knowledge layer for the web — highlight, annotate, understand, and listen to anything you read online.

---

## Overview

PageGist is a Chrome Extension monorepo designed to transform the web into your personal interactive knowledge base. Users can highlight webpage text, create contextual notes, persist annotations across browsing sessions, search saved insights in a central dashboard, and leverage backend AI capabilities for summarization and audio explanations.

> **Note**: Phase 1 provides a fully offline, privacy-first local storage foundation (`chrome.storage.local`). PostgreSQL and backend AI persistence can be enabled as an optional enhancement.

---

## System Architecture

```text
Chrome Extension (Manifest V3)
  ├── React UI (Popup, Options, Dashboard)
  ├── Content Script (Selection, Highlighting, DOM Anchoring)
  ├── Background Service Worker (Event handlers, Cross-tab communication)
  ├── Abstracted Storage Layer (chrome.storage.local)
  └── Typed Messaging Pipeline
        │
        ▼ (Optional Backend Integration)
Node.js Express Backend
  ├── Layered Architecture (Route -> Controller -> Validator -> Service)
  ├── Zod Request Validation & Helmet Security
  └── Prisma ORM -> PostgreSQL
```

---

## Tech Stack

### Extension

- **Framework**: React 18, Vite, TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Routing**: React Router DOM (Dashboard & Options navigation)
- **Testing**: Vitest

### Backend

- **Runtime**: Node.js, Express, TypeScript
- **Validation & Environment**: Zod, dotenv
- **Security & Logging**: Cors, Helmet, Pino
- **ORM & DB**: Prisma ORM, PostgreSQL (Optional for initial local phase)
- **Testing**: Vitest

---

## Repository Structure

```text
webmind/
├── extension/             # Chrome Extension (MV3 + React + Vite)
│   ├── public/            # Extension manifest & static icons
│   ├── src/
│   │   ├── background/    # MV3 Background Service Worker
│   │   ├── content/       # Content script & DOM interaction stubs
│   │   ├── popup/         # Extension toolbar popup interface
│   │   ├── options/       # PageGist configuration UI
│   │   ├── dashboard/     # Standalone knowledge management dashboard
│   │   ├── storage/       # Abstracted chrome.storage.local stores
│   │   ├── messaging/     # Typed extension messaging
│   │   ├── types/         # Core TypeScript schemas
│   │   └── lib/           # Utility functions & API client
│   └── tests/             # Vitest test suite
│
├── backend/               # Express + TypeScript REST API
│   ├── prisma/            # Database schema & migrations
│   ├── src/
│   │   ├── config/        # Environment validation with Zod
│   │   ├── controllers/   # Request/response handlers
│   │   ├── routes/        # API endpoint declarations
│   │   ├── services/      # Core business logic
│   │   ├── validators/    # Zod schema validators
│   │   ├── middleware/    # Error, logger, and security middlewares
│   │   └── ai/            # Structured stubs for future LLM & TTS
│   └── tests/             # Vitest API test suite
│
├── docs/                  # Architectural specs & Phase roadmap
│   ├── architecture.md
│   ├── extension-architecture.md
│   ├── annotation-system.md
│   ├── storage.md
│   ├── backend-architecture.md
│   ├── api.md
│   ├── database.md
│   └── roadmap.md
│
├── package.json           # Monorepo NPM Workspaces config
├── .gitignore
├── .env.example
└── README.md
```

---

## Prerequisites & Requirements

- **Node.js**: v18.0.0 or later
- **npm**: v9.0.0 or later
- **Google Chrome**: latest stable version
- **Docker**: **NOT USED** (Local setup only)

---

## Getting Started

### 1. Install Dependencies

From the repository root:

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` files in root, extension, and backend:

```bash
cp .env.example .env
cp extension/.env.example extension/.env
cp backend/.env.example backend/.env
```

---

## Running Development Servers

### Run Extension & Backend concurrently

```bash
npm run dev
```

### Run Extension development server only

```bash
npm run dev:extension
```

### Run Backend development server only

```bash
npm run dev:backend
```

---

## Building for Production

Build both the Chrome Extension bundle and the Backend bundle:

```bash
npm run build
```

This generates `extension/dist` containing the ready-to-load Manifest V3 Chrome Extension.

---

## Chrome Extension Installation Steps

1. Open **Google Chrome**.
2. Navigate to `chrome://extensions`.
3. Enable **Developer mode** toggle in the top-right corner.
4. Run `npm run build:extension` (or `npm run build`).
5. Click **Load unpacked** in the top-left toolbar.
6. Select the `extension/dist` directory from this project.
7. Pin **PageGist** to your browser toolbar!

---

## PostgreSQL Database Setup (Optional)

PostgreSQL is **not required** for initial local annotation functionality. When ready to sync annotations across backend services:

1. Install PostgreSQL locally.
2. Create a database named `webmind`:
   ```sql
   CREATE DATABASE webmind;
   ```
3. Update `backend/.env`:
   ```env
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/webmind"
   ```
4. Run Prisma migrations:
   ```bash
   cd backend
   npx prisma migrate dev
   npx prisma generate
   ```

---

## Testing & Verification

Run all test suites across the monorepo:

```bash
npm test
```

Lint all codebase files:

```bash
npm run lint
```

Format code with Prettier:

```bash
npm run format
```

---

## Development Roadmap

- **Phase 1 — Foundation (Completed)**: React UI, Chrome Extension MV3, local storage abstractions, Express layered architecture.
- **Phase 2 — Text Selection**: Detection heuristics and floating selection toolbar.
- **Phase 3 — Highlight Engine**: Multi-node DOM Range highlighting engine.
- **Phase 4 — Persistent Anchors**: Durable DOM path & context text restoration.
- **Phase 5 — Notes**: Contextual note attachment & standalone notes.
- **Phase 6 — Knowledge Dashboard**: Search, filtering, and tag management.
- **Phase 7 — Content Extraction**: Article readability heuristics & clean DOM extraction.
- **Phase 8 — AI Summaries**: LLM page summarization.
- **Phase 9 — Audio Summaries**: Text-to-speech audio player.
- **Phase 10 — Semantic Search**: Vector embeddings & pgvector integration.
- **Phase 11 — Ask My Notes**: RAG workflow over user annotations.
- **Phase 12 — Study Mode**: AI-generated flashcards & quiz material.
- **Phase 13 — Podcast Mode**: Conversational audio summaries.
- **Phase 14 — Cloud Sync**: Multi-device backend synchronization & accounts.
