export type StorageErrorCode =
  | "QUOTA_EXCEEDED"
  | "CONTEXT_INVALIDATED"
  | "STORAGE_ERROR"
  | "UNKNOWN";

export class StorageError extends Error {
  public readonly code: StorageErrorCode;

  constructor(code: StorageErrorCode, message: string) {
    super(message);
    this.name = "StorageError";
    this.code = code;
    Object.setPrototypeOf(this, StorageError.prototype);
  }
}

function classifyStorageMessage(message: string): StorageErrorCode {
  const lower = message.toLowerCase();
  if (lower.includes("quota") || lower.includes("quota_bytes")) {
    return "QUOTA_EXCEEDED";
  }
  if (lower.includes("context invalidated")) {
    return "CONTEXT_INVALIDATED";
  }
  return "STORAGE_ERROR";
}

function toStorageError(err: unknown, fallbackMessage: string): StorageError {
  if (err instanceof StorageError) return err;
  const message =
    err instanceof Error
      ? err.message
      : typeof err === "string"
        ? err
        : fallbackMessage;
  return new StorageError(classifyStorageMessage(message), message);
}

function getChromeRuntimeError(): StorageError | null {
  if (typeof chrome === "undefined" || !chrome.runtime?.lastError) {
    return null;
  }
  const msg = chrome.runtime.lastError.message || "Unknown chrome.storage error";
  return new StorageError(classifyStorageMessage(msg), msg);
}

/**
 * Safe wrapper around chrome.storage.local with error handling and localStorage fallback for dev/test environments.
 */
export class ChromeStorageWrapper {
  private isChromeStorageAvailable(): boolean {
    return (
      typeof chrome !== "undefined" &&
      typeof chrome.storage !== "undefined" &&
      typeof chrome.storage.local !== "undefined"
    );
  }

  async get<T>(key: string): Promise<T | null> {
    if (this.isChromeStorageAvailable()) {
      return new Promise((resolve) => {
        try {
          chrome.storage.local.get([key], (result) => {
            const runtimeErr = getChromeRuntimeError();
            if (runtimeErr) {
              console.error(`[PageGist Storage] Failed to read "${key}":`, runtimeErr.message);
              resolve(null);
              return;
            }
            resolve((result?.[key] as T) ?? null);
          });
        } catch (err) {
          console.error(`[PageGist Storage] Unexpected error reading "${key}":`, err);
          resolve(null);
        }
      });
    }

    try {
      const item = localStorage.getItem(key);
      return item ? (JSON.parse(item) as T) : null;
    } catch (err) {
      console.error(`[PageGist Storage] Failed to read "${key}" from localStorage:`, err);
      return null;
    }
  }

  async set<T>(key: string, value: T): Promise<void> {
    if (this.isChromeStorageAvailable()) {
      return new Promise((resolve, reject) => {
        try {
          chrome.storage.local.set({ [key]: value }, () => {
            const runtimeErr = getChromeRuntimeError();
            if (runtimeErr) {
              console.error(`[PageGist Storage] Failed to save "${key}":`, runtimeErr.message);
              reject(runtimeErr);
              return;
            }
            resolve();
          });
        } catch (err) {
          const storageErr = toStorageError(err, `Failed to save "${key}"`);
          console.error(`[PageGist Storage] Unexpected error saving "${key}":`, storageErr.message);
          reject(storageErr);
        }
      });
    }

    if (typeof localStorage === "undefined") {
      return;
    }

    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      const domErr = err as { name?: string; message?: string };
      const isQuota =
        domErr?.name === "QuotaExceededError" ||
        domErr?.name === "NS_ERROR_DOM_QUOTA_REACHED";
      const storageErr = new StorageError(
        isQuota ? "QUOTA_EXCEEDED" : "STORAGE_ERROR",
        domErr?.message || `Failed to save "${key}" to localStorage`,
      );
      console.error(`[PageGist Storage] Failed to save "${key}" to localStorage:`, storageErr.message);
      throw storageErr;
    }
  }

  async remove(key: string): Promise<void> {
    if (this.isChromeStorageAvailable()) {
      return new Promise((resolve, reject) => {
        try {
          chrome.storage.local.remove([key], () => {
            const runtimeErr = getChromeRuntimeError();
            if (runtimeErr) {
              console.error(`[PageGist Storage] Failed to remove "${key}":`, runtimeErr.message);
              reject(runtimeErr);
              return;
            }
            resolve();
          });
        } catch (err) {
          const storageErr = toStorageError(err, `Failed to remove "${key}"`);
          console.error(`[PageGist Storage] Unexpected error removing "${key}":`, storageErr.message);
          reject(storageErr);
        }
      });
    }

    if (typeof localStorage === "undefined") {
      return;
    }

    try {
      localStorage.removeItem(key);
    } catch (err) {
      const storageErr = toStorageError(err, `Failed to remove "${key}" from localStorage`);
      console.error(`[PageGist Storage] Failed to remove "${key}":`, storageErr.message);
      throw storageErr;
    }
  }

  async clear(): Promise<void> {
    if (this.isChromeStorageAvailable()) {
      return new Promise((resolve, reject) => {
        try {
          chrome.storage.local.clear(() => {
            const runtimeErr = getChromeRuntimeError();
            if (runtimeErr) {
              console.error("[PageGist Storage] Failed to clear storage:", runtimeErr.message);
              reject(runtimeErr);
              return;
            }
            resolve();
          });
        } catch (err) {
          const storageErr = toStorageError(err, "Failed to clear storage");
          console.error("[PageGist Storage] Unexpected error clearing storage:", storageErr.message);
          reject(storageErr);
        }
      });
    }

    if (typeof localStorage === "undefined") {
      return;
    }

    try {
      localStorage.clear();
    } catch (err) {
      const storageErr = toStorageError(err, "Failed to clear localStorage");
      console.error("[PageGist Storage] Failed to clear localStorage:", storageErr.message);
      throw storageErr;
    }
  }
}

export const chromeStorage = new ChromeStorageWrapper();
