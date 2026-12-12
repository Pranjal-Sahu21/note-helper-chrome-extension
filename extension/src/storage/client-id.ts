import { STORAGE_KEYS } from "../config/constants";
import { chromeStorage } from "./chrome-storage";

let cachedClientId: string | null = null;
let pendingClientIdPromise: Promise<string> | null = null;

function generateUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 11)}`;
}

/**
 * Returns the persistent anonymous client UUID for this browser profile,
 * generating and storing it once in chrome.storage.local on first use.
 */
export async function getOrCreateClientId(): Promise<string> {
  if (cachedClientId) {
    return cachedClientId;
  }

  if (pendingClientIdPromise) {
    return pendingClientIdPromise;
  }

  pendingClientIdPromise = (async () => {
    const existing = await chromeStorage.get<string>(STORAGE_KEYS.CLIENT_ID);
    if (typeof existing === "string" && existing.trim().length > 0) {
      cachedClientId = existing.trim();
      return cachedClientId;
    }

    const created = generateUuid();
    await chromeStorage.set(STORAGE_KEYS.CLIENT_ID, created);
    cachedClientId = created;
    return created;
  })();

  try {
    return await pendingClientIdPromise;
  } finally {
    pendingClientIdPromise = null;
  }
}

export function resetCachedClientIdForTests(): void {
  cachedClientId = null;
  pendingClientIdPromise = null;
}
