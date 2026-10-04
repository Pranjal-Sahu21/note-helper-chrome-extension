# WebMind Development Roadmap

---

### Phase 1 â€” Foundation (Completed)

- React UI setup (Popup, Options, Dashboard)
- Chrome Extension Manifest V3 configuration
- Abstracted `chrome.storage.local` store implementation
- Express + TypeScript backend foundation with layered structure
- Vitest testing framework & npm workspaces setup

---

### Phase 2 â€” Text Selection

- In-page selection listener in content script
- Contextual selection detection heuristics
- Floating toolbar UI injection on text highlight selection

---

### Phase 3 â€” Highlight Engine

- DOM Range wrapping algorithm
- Multi-node and inline element highlight rendering
- Color picker selection (yellow, green, blue, pink)

---

### Phase 4 â€” Persistent Anchors

- DOM path computation & contextual anchor creation
- Page load re-anchoring & highlight restoration pipeline

---

### Phase 5 â€” Notes

- Contextual notes attached to highlights
- Standalone page notes
- Popover note editing interface

---

### Phase 6 â€” Knowledge Dashboard

- Search annotations across text, notes, and domains
- Filter by annotation types (Highlights, Notes, Summaries)
- One-click navigation jump back to original webpage source URLs

---

### Phase 7 â€” Content Extraction

- Article readability heuristics
- DOM extraction pipeline filtering out ads, navbars, sidebars, and footers

---

### Phase 8 â€” AI Summaries

- LLM backend integration (OpenAI / Anthropic API)
- Summary modes: Quick, Detailed, Study, Simple

---

### Phase 9 â€” Audio Summaries

- Text-to-speech audio generation pipeline
- In-page and popup audio player controls

---

### Phase 10 â€” Semantic Search

- Text embedding generation
- Vector similarity search with PostgreSQL `pgvector`

---

### Phase 11 â€” Ask My Notes

- Retrieval-Augmented Generation (RAG) over saved user annotations
- Conversational Q&A interface in Dashboard

---

### Phase 12 â€” Study Mode

- AI-generated flashcards and interactive self-quizzes

---

### Phase 13 â€” Podcast Mode

- Turn web articles into two-speaker conversational podcast audio files

---

### Phase 14 â€” Cloud Sync

- User accounts, cloud database persistence, and cross-device synchronization
