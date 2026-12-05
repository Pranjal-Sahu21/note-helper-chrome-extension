export const DEFAULT_API_URL = "https://note-helper-chrome-extension.onrender.com/api";

export const STORAGE_KEYS = {
  ANNOTATIONS: "webmind_annotations",
  NOTES: "webmind_notes",
  SUMMARIES: "webmind_summaries",
  SETTINGS: "webmind_settings",
} as const;

export const DEFAULT_SETTINGS = {
  apiUrl: DEFAULT_API_URL,
  theme: "system" as const,
  autoHighlight: true,
  defaultColor: "yellow",
};
