export const DEFAULT_API_URL = "https://note-helper-chrome-extension.onrender.com/api";

export const STORAGE_KEYS = {
  ANNOTATIONS: "pagegist_annotations",
  NOTES: "pagegist_notes",
  SUMMARIES: "pagegist_summaries",
  SETTINGS: "pagegist_settings",
  CLIENT_ID: "pagegist_client_id",
} as const;

export const DEFAULT_SETTINGS = {
  apiUrl: DEFAULT_API_URL,
  theme: "system" as const,
  autoHighlight: true,
  defaultColor: "yellow",
};
