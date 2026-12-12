import { Annotation } from "../types/annotation";
import { Note } from "../types/note";
import { Summary, SummaryMode } from "../types/summary";
import { AudioSummary } from "../types/audio";
import { DEFAULT_API_URL } from "../config/constants";
import { getOrCreateClientId } from "../storage/client-id";

const API_BASE_URL = import.meta.env.VITE_API_URL || DEFAULT_API_URL;

async function fetchJson<T>(
  endpoint: string,
  options?: RequestInit,
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const clientId = await getOrCreateClientId();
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
    throw new Error(
      `API Error (${response.status}): ${errorText || response.statusText}`,
    );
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

export async function generateSummary(
  url: string,
  mode: SummaryMode = "quick",
): Promise<Summary> {
  return fetchJson<Summary>("/summaries", {
    method: "POST",
    body: JSON.stringify({ url, mode }),
  });
}

export async function generateAudio(summaryId: string): Promise<AudioSummary> {
  return fetchJson<AudioSummary>("/audio", {
    method: "POST",
    body: JSON.stringify({ summaryId }),
  });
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
