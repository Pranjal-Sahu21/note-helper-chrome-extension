/**
 * Safe wrapper around chrome.storage.local with in-memory / localStorage fallback for dev environments.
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
        chrome.storage.local.get([key], (result) => {
          resolve((result[key] as T) ?? null);
        });
      });
    }

    try {
      const item = localStorage.getItem(key);
      return item ? (JSON.parse(item) as T) : null;
    } catch {
      return null;
    }
  }

  async set<T>(key: string, value: T): Promise<void> {
    if (this.isChromeStorageAvailable()) {
      return new Promise((resolve) => {
        chrome.storage.local.set({ [key]: value }, () => {
          resolve();
        });
      });
    }

    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Fallback ignore error in unsupported environments
    }
  }

  async remove(key: string): Promise<void> {
    if (this.isChromeStorageAvailable()) {
      return new Promise((resolve) => {
        chrome.storage.local.remove([key], () => {
          resolve();
        });
      });
    }

    try {
      localStorage.removeItem(key);
    } catch {
      // Fallback ignore error
    }
  }

  async clear(): Promise<void> {
    if (this.isChromeStorageAvailable()) {
      return new Promise((resolve) => {
        chrome.storage.local.clear(() => {
          resolve();
        });
      });
    }

    try {
      localStorage.clear();
    } catch {
      // Fallback ignore error
    }
  }
}

export const chromeStorage = new ChromeStorageWrapper();
