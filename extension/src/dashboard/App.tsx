import React, { useEffect, useState } from "react";
import {
  Brain,
  Search,
  Highlighter,
  FileText,
  Sparkles,
  ExternalLink,
  Trash2,
} from "lucide-react";
import { annotationStore } from "../storage/annotation-store";
import { noteStore } from "../storage/note-store";
import { Annotation } from "../types/annotation";
import { Note } from "../types/note";
import { extractDomain, formatDate } from "../lib/utils";

type TabType = "all" | "highlights" | "notes" | "summaries";

const COLOR_STYLES: Record<string, { bg: string; border: string; badgeBg: string; text: string }> = {
  yellow: {
    bg: "bg-yellow-500/10",
    border: "border-yellow-500",
    badgeBg: "bg-yellow-400",
    text: "text-yellow-400",
  },
  green: {
    bg: "bg-green-500/10",
    border: "border-green-500",
    badgeBg: "bg-green-400",
    text: "text-green-400",
  },
  blue: {
    bg: "bg-blue-500/10",
    border: "border-blue-500",
    badgeBg: "bg-blue-400",
    text: "text-blue-400",
  },
  pink: {
    bg: "bg-pink-500/10",
    border: "border-pink-500",
    badgeBg: "bg-pink-400",
    text: "text-pink-400",
  },
};

export default function App() {

  const [activeTab, setActiveTab] = useState<TabType>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);

  const loadData = async () => {
    const annList = await annotationStore.getAll();
    const noteList = await noteStore.getAll();
    setAnnotations(annList);
    setNotes(noteList);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDeleteAnnotation = async (id: string) => {
    await annotationStore.delete(id);
    loadData();
  };

  const handleDeleteNote = async (id: string) => {
    await noteStore.delete(id);
    loadData();
  };

  const filteredAnnotations = annotations.filter(
    (item) =>
      item.selectedText.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.note &&
        item.note.toLowerCase().includes(searchQuery.toLowerCase())) ||
      item.url.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const filteredNotes = notes.filter(
    (item) =>
      item.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.title &&
        item.title.toLowerCase().includes(searchQuery.toLowerCase())),
  );

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-200 font-normal flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-zinc-800 bg-zinc-900/80 backdrop-blur sticky top-0 z-10 px-8 py-5">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Brain className="w-8 h-8 text-blue-500" />
            <h1 className="text-2xl font-normal tracking-tight text-white">
              WebMind Dashboard
            </h1>
          </div>

          <div className="relative w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search annotations..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-10 pr-4 py-2 text-xs font-normal text-white focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-6xl mx-auto w-full flex-1 p-8">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-zinc-800 mb-8 pb-3">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2 rounded-md text-xs font-normal transition-colors ${
              activeTab === "all"
                ? "bg-blue-600/20 text-blue-300 border border-blue-500/40"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            All ({annotations.length + notes.length})
          </button>
          <button
            onClick={() => setActiveTab("highlights")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-normal transition-colors ${
              activeTab === "highlights"
                ? "bg-blue-600/20 text-blue-300 border border-blue-500/40"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Highlighter className="w-3.5 h-3.5 text-yellow-400" />
            Highlights ({annotations.length})
          </button>
          <button
            onClick={() => setActiveTab("notes")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-normal transition-colors ${
              activeTab === "notes"
                ? "bg-blue-600/20 text-blue-300 border border-blue-500/40"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-blue-400" />
            Notes ({notes.length})
          </button>
          <button
            onClick={() => setActiveTab("summaries")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-normal transition-colors ${
              activeTab === "summaries"
                ? "bg-blue-600/20 text-blue-300 border border-blue-500/40"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            Summaries (0)
          </button>
        </div>

        {/* Content List */}
        {activeTab === "all" &&
          filteredAnnotations.length === 0 &&
          filteredNotes.length === 0 && (
            <div className="text-center py-20 border border-dashed border-zinc-800/80 rounded-xl bg-zinc-900/40">
              <Brain className="w-10 h-10 text-blue-500/50 mx-auto mb-3" />
              <h2 className="text-lg font-normal text-white mb-1">
                No saved annotations yet
              </h2>
              <p className="text-xs text-zinc-400 font-normal">
                Start highlighting text or saving notes across web pages to
                populate your knowledge layer.
              </p>
            </div>
          )}

        {/* Highlights Section */}
        {(activeTab === "all" || activeTab === "highlights") &&
          filteredAnnotations.length > 0 && (
            <div className="space-y-3 mb-10">
              <h2 className="text-lg font-normal text-white mb-4">
                Highlights
              </h2>
              {filteredAnnotations.map((item) => {
                const colorStyle = COLOR_STYLES[item.color] || COLOR_STYLES.yellow;
                return (
                  <div
                    key={item.id}
                    className="bg-zinc-900/80 border border-zinc-800 rounded-lg p-5 transition-all hover:border-blue-500/50 font-normal"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2 flex-1">
                        <p className={`text-sm text-zinc-200 ${colorStyle.bg} border-l-2 ${colorStyle.border} pl-3 py-1.5 font-normal`}>
                          "{item.selectedText}"
                        </p>
                        {item.note && (
                          <p className="text-xs text-blue-300 font-normal pl-3">
                            📝 Note: {item.note}
                          </p>
                        )}
                        <div className="flex items-center gap-3 text-[11px] text-zinc-400 pt-1 font-normal">
                          <span className="flex items-center gap-1.5 capitalize">
                            <span className={`w-2 h-2 rounded-full ${colorStyle.badgeBg}`} />
                            {item.color || "yellow"}
                          </span>
                          <span>•</span>
                          <span>{extractDomain(item.url)}</span>
                          <span>•</span>
                          <span>{formatDate(item.createdAt)}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 text-zinc-400 hover:text-blue-400 transition-colors"
                          title="Jump to source URL"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <button
                          onClick={() => handleDeleteAnnotation(item.id)}
                          className="p-2 text-zinc-400 hover:text-red-400 transition-colors"
                          title="Delete highlight"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        {/* Notes Section */}
        {(activeTab === "all" || activeTab === "notes") &&
          filteredNotes.length > 0 && (
            <div className="space-y-3 mb-10">
              <h2 className="text-lg font-normal text-white mb-4">
                Standalone Notes
              </h2>
              {filteredNotes.map((item) => (
                <div
                  key={item.id}
                  className="bg-zinc-900/80 border border-zinc-800 rounded-lg p-5 transition-all hover:border-blue-500/50 font-normal"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1 flex-1">
                      {item.title && (
                        <h3 className="text-base font-normal text-white">
                          {item.title}
                        </h3>
                      )}
                      <p className="text-xs text-zinc-300 font-normal">
                        {item.content}
                      </p>
                      <div className="text-[11px] text-zinc-400 pt-2 font-normal">
                        <span>{formatDate(item.createdAt)}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteNote(item.id)}
                      className="p-2 text-zinc-400 hover:text-red-400 transition-colors"
                      title="Delete note"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

        {/* Summaries Empty State */}
        {activeTab === "summaries" && (
          <div className="text-center py-20 border border-dashed border-zinc-800/80 rounded-xl bg-zinc-900/40">
            <Sparkles className="w-10 h-10 text-blue-500/50 mx-auto mb-3" />
            <h2 className="text-lg font-normal text-white mb-1">
              AI Summaries coming in Phase 8
            </h2>
          </div>
        )}
      </main>
    </div>
  );
}
