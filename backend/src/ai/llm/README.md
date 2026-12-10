# AI LLM Architecture — PageGist

## Future Integration Pipeline

```text
Webpage HTML
    │
    ▼
DOM Content Extraction (Readability heuristics)
    │
    ▼
Clean Main Content + Headings
    │
    ▼
LLM Prompt Builder & Token Limiter
    │
    ▼
LLM Generation (OpenAI / Anthropic API)
    │
    ▼
Structured JSON Output
```

## Security & API Key Isolation

- All LLM API keys (`OPENAI_API_KEY`) reside strictly on the Node.js backend.
- Neither Chrome Extension bundles nor client-side code will ever hold or expose LLM API credentials.
