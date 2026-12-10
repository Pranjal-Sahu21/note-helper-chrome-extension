# Summarization Module Architecture — PageGist

## Summary Modes

1. **Quick**: 3-bullet concise summary focusing on key takeaways.
2. **Detailed**: Comprehensive section-by-section breakdown of main arguments.
3. **Study**: Key term definitions, main concepts, and Q&A flashcard generation.
4. **Simple**: ELI5 plain language explanation.

## Content Extraction Strategy

PageGist content extraction filters noise prior to LLM processing:

- **Filtered Elements**: `navbar`, `header`, `footer`, `aside`, `.ad`, `#comments`, `.sidebar`, cookie consent banners.
- **Retained Elements**: `<article>`, `p`, `h1`-`h6`, `ul`, `ol`, `blockquote`.
