import { Annotation } from "../types/annotation";
import { Note } from "../types/note";
import { Summary, SummaryMode } from "../types/summary";
import { AudioSummary } from "../types/audio";
import { UserSettings } from "../types/common";
import { DEFAULT_API_URL, STORAGE_KEYS } from "../config/constants";
import { chromeStorage } from "../storage/chrome-storage";
import { getOrCreateClientId } from "../storage/client-id";

export class ApiError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

export function isValidApiBaseUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === "https:") {
      return true;
    }
    if (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function normalizeApiBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

/**
 * Resolves the active backend API base URL in priority order:
 * 1. User-configured `apiUrl` in extension settings (`chrome.storage.local`)
 * 2. Build-time `VITE_API_URL` environment variable
 * 3. `DEFAULT_API_URL`
 */
export async function getApiBaseUrl(): Promise<string> {
  const settings = await chromeStorage.get<Partial<UserSettings>>(STORAGE_KEYS.SETTINGS);
  const configured = settings?.apiUrl?.trim();
  if (configured && isValidApiBaseUrl(configured)) {
    return normalizeApiBaseUrl(configured);
  }

  const envUrl = import.meta.env.VITE_API_URL?.trim();
  if (envUrl && isValidApiBaseUrl(envUrl)) {
    return normalizeApiBaseUrl(envUrl);
  }

  return normalizeApiBaseUrl(DEFAULT_API_URL);
}

async function fetchJson<T>(
  endpoint: string,
  options?: RequestInit,
): Promise<T> {
  const [baseUrl, clientId] = await Promise.all([
    getApiBaseUrl(),
    getOrCreateClientId(),
  ]);
  const url = `${baseUrl}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      "x-client-id": clientId,
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    const errorText = await response.text();
    let message = errorText || response.statusText || "Server returned an error.";
    try {
      const parsed = JSON.parse(errorText) as { message?: string; error?: string };
      if (parsed?.message) {
        message = parsed.message;
      } else if (parsed?.error) {
        message = parsed.error;
      }
    } catch {
      // Keep raw errorText when response is not JSON
    }
    throw new ApiError(response.status, message);
  }

  return response.json() as Promise<T>;
}

export async function getAnnotations(): Promise<Annotation[]> {
  return fetchJson<Annotation[]>("/annotations");
}

export async function createAnnotation(
  data: Omit<Annotation, "id" | "createdAt" | "updatedAt">,
): Promise<Annotation> {
  return fetchJson<Annotation>("/annotations", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateAnnotation(
  id: string,
  data: Partial<Annotation>,
): Promise<Annotation> {
  return fetchJson<Annotation>(`/annotations/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteAnnotation(
  id: string,
): Promise<{ success: boolean }> {
  return fetchJson<{ success: boolean }>(`/annotations/${id}`, {
    method: "DELETE",
  });
}

export interface GenerateSummaryInput {
  url: string;
  title?: string;
  textContent: string;
  mode?: SummaryMode;
}

export async function generateSummary(
  input: GenerateSummaryInput,
): Promise<Summary> {
  return fetchJson<Summary>("/summaries", {
    method: "POST",
    body: JSON.stringify({
      ...input,
      mode: input.mode ?? "quick",
    }),
  });
}

export async function generateAudio(summaryId: string): Promise<AudioSummary> {
  return fetchJson<AudioSummary>("/audio", {
    method: "POST",
    body: JSON.stringify({ summaryId }),
  });
}

/**
 * Requests a synthesized `en-IN-NeerjaNeural` MP3 audio file for the given
 * summary Markdown content from the backend (`POST /api/audio/synthesize`).
 */
export async function synthesizeAudioMp3(content: string): Promise<Blob> {
  const [baseUrl, clientId] = await Promise.all([
    getApiBaseUrl(),
    getOrCreateClientId(),
  ]);
  const response = await fetch(`${baseUrl}/audio/synthesize`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-client-id": clientId,
    },
    body: JSON.stringify({ content }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    let message = errorText || response.statusText || "Failed to generate MP3 audio.";
    try {
      const parsed = JSON.parse(errorText) as { message?: string; error?: string };
      if (parsed?.message) message = parsed.message;
      else if (parsed?.error) message = parsed.error;
    } catch {
      // Keep raw errorText
    }
    throw new ApiError(response.status, message);
  }

  return response.blob();
}

export interface SyncResponse {
  synced: { annotations: number; notes: number; summaries: number };
  skipped: { annotations: number; notes: number; summaries: number };
}

export async function syncLocalData(payload: {
  annotations: Annotation[];
  notes: Note[];
  summaries: Summary[];
}): Promise<SyncResponse> {
  return fetchJson<SyncResponse>("/sync", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
