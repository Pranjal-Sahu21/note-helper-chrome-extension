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
      (item.note && item.note.toLowerCase().includes(searchQuery.toLowerCase())) ||
      item.url.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredNotes = notes.filter(
    (item) =>
      item.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.title && item.title.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200 font-normal flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-zinc-800/80 bg-zinc-900/50 backdrop-blur sticky top-0 z-10 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Brain className="w-6 h-6 text-indigo-400" />
            <h1 className="text-base font-normal tracking-tight text-zinc-100">
              WebMind Dashboard
            </h1>
          </div>

          <div className="relative w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search annotations..."
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-9 pr-4 py-2 text-xs font-normal text-zinc-200 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-6xl mx-auto w-full flex-1 p-6">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-zinc-800 mb-6 pb-2">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-3 py-1.5 rounded-md text-xs font-normal transition-colors ${
              activeTab === "all"
                ? "bg-zinc-800 text-zinc-100"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            All ({annotations.length + notes.length})
          </button>
          <button
            onClick={() => setActiveTab("highlights")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-normal transition-colors ${
              activeTab === "highlights"
                ? "bg-zinc-800 text-zinc-100"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Highlighter className="w-3.5 h-3.5 text-yellow-400" />
            Highlights ({annotations.length})
          </button>
          <button
            onClick={() => setActiveTab("notes")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-normal transition-colors ${
              activeTab === "notes"
                ? "bg-zinc-800 text-zinc-100"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-indigo-400" />
            Notes ({notes.length})
          </button>
          <button
            onClick={() => setActiveTab("summaries")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-normal transition-colors ${
              activeTab === "summaries"
                ? "bg-zinc-800 text-zinc-100"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            Summaries (0)
          </button>
        </div>

        {/* Content List */}
        {activeTab === "all" &&
          filteredAnnotations.length === 0 &&
          filteredNotes.length === 0 && (
            <div className="text-center py-16 border border-dashed border-zinc-800/80 rounded-xl">
              <Brain className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
              <p className="text-sm font-normal text-zinc-400">
                No saved annotations yet.
              </p>
              <p className="text-xs text-zinc-400 mt-1 font-normal">
                Start highlighting text or saving notes across web pages to populate your knowledge layer.
              </p>
            </div>
          )}

        {/* Highlights Section */}
        {(activeTab === "all" || activeTab === "highlights") &&
          filteredAnnotations.length > 0 && (
            <div className="space-y-3 mb-8">
              <h2 className="text-xs font-normal uppercase tracking-wider text-zinc-400 mb-3">
                Highlights
              </h2>
              {filteredAnnotations.map((item) => (
                <div
                  key={item.id}
                  className="bg-zinc-900/70 border border-zinc-800/90 rounded-lg p-4 transition-all hover:border-zinc-700 font-normal"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <p className="text-sm text-zinc-200 bg-yellow-500/10 border-l-2 border-yellow-500 pl-3 py-1 font-normal">
                        "{item.selectedText}"
                      </p>
                      {item.note && (
                        <p className="text-xs text-indigo-300 font-normal pl-3">
                          📝 Note: {item.note}
                        </p>
                      )}
                      <div className="flex items-center gap-3 text-[11px] text-zinc-400 pt-1 font-normal">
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
                        className="p-1.5 text-zinc-400 hover:text-indigo-400 transition-colors"
                        title="Jump to source URL"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => handleDeleteAnnotation(item.id)}
                        className="p-1.5 text-zinc-400 hover:text-red-400 transition-colors"
                        title="Delete highlight"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

        {/* Notes Section */}
        {(activeTab === "all" || activeTab === "notes") &&
          filteredNotes.length > 0 && (
            <div className="space-y-3 mb-8">
              <h2 className="text-xs font-normal uppercase tracking-wider text-zinc-400 mb-3">
                Standalone Notes
              </h2>
              {filteredNotes.map((item) => (
                <div
                  key={item.id}
                  className="bg-zinc-900/70 border border-zinc-800/90 rounded-lg p-4 transition-all hover:border-zinc-700 font-normal"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1 flex-1">
                      {item.title && (
                        <h3 className="text-sm font-normal text-zinc-100">
                          {item.title}
                        </h3>
                      )}
                      <p className="text-xs text-zinc-300 font-normal">{item.content}</p>
                      <div className="text-[11px] text-zinc-400 pt-2 font-normal">
                        <span>{formatDate(item.createdAt)}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteNote(item.id)}
                      className="p-1.5 text-zinc-400 hover:text-red-400 transition-colors"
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
          <div className="text-center py-16 border border-dashed border-zinc-800/80 rounded-xl">
            <Sparkles className="w-8 h-8 text-purple-400/60 mx-auto mb-3" />
            <p className="text-sm font-normal text-zinc-400">
              AI Summaries coming in Phase 8.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
