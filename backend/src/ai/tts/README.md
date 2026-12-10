# Text-to-Speech (TTS) Module Architecture — PageGist

## Future Audio Modes

1. **Short Summary**: 60-second spoken overview.
2. **Detailed Summary**: Full article narrative read with dynamic emphasis.
3. **Study Explanation**: Audio breakdown explaining complex terms.
4. **Podcast Mode**: Two-voice natural conversational dialogue discussing the article.

## Audio Processing Pipeline

```text
Text Summary / Script
    │
    ▼
SSML Markup Enrichment (Pauses, emphasis, voice tags)
    │
    ▼
TTS API Generation (OpenAI Audio / ElevenLabs)
    │
    ▼
MP3 Stream / Cloud Storage Audio URL
```
