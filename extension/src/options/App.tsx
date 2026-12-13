import React, { useEffect, useState } from "react";
import { DEFAULT_API_URL, DEFAULT_SETTINGS, STORAGE_KEYS } from "../config/constants";
import { isValidApiBaseUrl } from "../lib/api";
import { chromeStorage } from "../storage/chrome-storage";
import { ThemeMode, UserSettings } from "../types/common";
import { Save, Check } from "lucide-react";

export default function App() {
  const [apiUrl, setApiUrl] = useState<string>(DEFAULT_API_URL);
  const [theme, setTheme] = useState<ThemeMode>(DEFAULT_SETTINGS.theme);
  const [saved, setSaved] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    chromeStorage.get<Partial<UserSettings>>(STORAGE_KEYS.SETTINGS).then((stored) => {
      if (!stored) return;
      if (stored.apiUrl?.trim()) setApiUrl(stored.apiUrl.trim());
      if (stored.theme) setTheme(stored.theme);
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const normalizedUrl = apiUrl.trim().replace(/\/+$/, "") || DEFAULT_API_URL;
    if (!isValidApiBaseUrl(normalizedUrl)) {
      setError("Enter a valid https:// URL (or http://localhost / http://127.0.0.1 for local dev).");
      return;
    }

    try {
      setApiUrl(normalizedUrl);
      const existing =
        (await chromeStorage.get<Partial<UserSettings>>(STORAGE_KEYS.SETTINGS)) || {};
      await chromeStorage.set<UserSettings>(STORAGE_KEYS.SETTINGS, {
        ...DEFAULT_SETTINGS,
        ...existing,
        apiUrl: normalizedUrl,
        theme,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-zinc-800 p-8 font-normal">
      <div className="max-w-xl mx-auto bg-white/85 backdrop-blur-sm border border-zinc-200/80 rounded-xl p-8 shadow-sm">
        <div className="flex items-center gap-3 pb-5 border-b border-zinc-200 mb-8">
          <img src="/icon.svg" alt="PageGist Logo" className="w-7 h-7 rounded-md object-cover" />
          <h1 className="text-2xl font-normal tracking-tight text-zinc-950">
            PageGist Settings
          </h1>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          <div>
            <label className="block text-xs font-normal uppercase tracking-wider text-zinc-600 mb-2">
              Backend API URL
            </label>
            <input
              type="text"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-3 text-sm font-normal text-zinc-900 focus:outline-none focus:border-blue-500 transition-colors"
              placeholder="http://localhost:5000/api"
            />
            <p className="text-xs text-zinc-500 mt-1.5 font-normal">
              URL endpoint for the PageGist Express REST backend API.
            </p>
          </div>

          <div>
            <label className="block text-xs font-normal uppercase tracking-wider text-zinc-600 mb-2">
              Theme Preference
            </label>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemeMode)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-3 text-sm font-normal text-zinc-900 focus:outline-none focus:border-blue-500 transition-colors"
            >
              <option value="system">System Default</option>
              <option value="light">Light Theme</option>
              <option value="dark">Dark Theme</option>
            </select>
          </div>

          <div className="pt-6 border-t border-zinc-200 flex items-center justify-between">
            {error ? (
              <span className="text-xs text-red-600 font-normal">{error}</span>
            ) : saved ? (
              <span className="flex items-center gap-1.5 text-xs text-emerald-600 font-normal">
                <Check className="w-4 h-4" /> Settings Saved!
              </span>
            ) : (
              <span />
            )}

            <button
              type="submit"
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-normal text-xs py-2.5 px-5 rounded-lg transition-colors shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>Save Settings</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
