import React, { useState } from "react";
import { DEFAULT_API_URL } from "../config/constants";
import { Save, Check } from "lucide-react";

export default function App() {
  const [apiUrl, setApiUrl] = useState<string>(DEFAULT_API_URL);
  const [theme, setTheme] = useState<string>("light");
  const [saved, setSaved] = useState<boolean>(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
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
              onChange={(e) => setTheme(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-3 text-sm font-normal text-zinc-900 focus:outline-none focus:border-blue-500 transition-colors"
            >
              <option value="system">System Default</option>
              <option value="light">Light Theme</option>
              <option value="dark">Dark Theme</option>
            </select>
          </div>

          <div className="pt-6 border-t border-zinc-200 flex items-center justify-between">
            {saved ? (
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
