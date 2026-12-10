# PageGist Development Roadmap

---

### Phase 1 Ã¢â‚¬â€ Foundation (Completed)

- React UI setup (Popup, Options, Dashboard)
- Chrome Extension Manifest V3 configuration
- Abstracted `chrome.storage.local` store implementation
- Express + TypeScript backend foundation with layered structure
- Vitest testing framework & npm workspaces setup

---

### Phase 2 Ã¢â‚¬â€ Text Selection

- In-page selection listener in content script
- Contextual selection detection heuristics
- Floating toolbar UI injection on text highlight selection

---

### Phase 3 Ã¢â‚¬â€ Highlight Engine

- DOM Range wrapping algorithm
- Multi-node and inline element highlight rendering
- Color picker selection (yellow, green, blue, pink)

---

### Phase 4 Ã¢â‚¬â€ Persistent Anchors

- DOM path computation & contextual anchor creation
- Page load re-anchoring & highlight restoration pipeline

---

### Phase 5 Ã¢â‚¬â€ Notes

- Contextual notes attached to highlights
- Standalone page notes
- Popover note editing interface

---

### Phase 6 Ã¢â‚¬â€ Knowledge Dashboard

- Search annotations across text, notes, and domains
- Filter by annotation types (Highlights, Notes, Summaries)
- One-click navigation jump back to original webpage source URLs

---

### Phase 7 Ã¢â‚¬â€ Content Extraction

- Article readability heuristics
- DOM extraction pipeline filtering out ads, navbars, sidebars, and footers

---

### Phase 8 Ã¢â‚¬â€ AI Summaries

- LLM backend integration (OpenAI / Anthropic API)
- Summary modes: Quick, Detailed, Study, Simple

---

### Phase 9 Ã¢â‚¬â€ Audio Summaries

- Text-to-speech audio generation pipeline
- In-page and popup audio player controls

---

### Phase 10 Ã¢â‚¬â€ Semantic Search

- Text embedding generation
- Vector similarity search with PostgreSQL `pgvector`

---

### Phase 11 Ã¢â‚¬â€ Ask My Notes

- Retrieval-Augmented Generation (RAG) over saved user annotations
- Conversational Q&A interface in Dashboard

---

### Phase 12 Ã¢â‚¬â€ Study Mode

- AI-generated flashcards and interactive self-quizzes

---

### Phase 13 Ã¢â‚¬â€ Podcast Mode

- Turn web articles into two-speaker conversational podcast audio files

---

### Phase 14 Ã¢â‚¬â€ Cloud Sync

- User accounts, cloud database persistence, and cross-device synchronization
