const fs = require('fs');
let code = fs.readFileSync('extension/src/popup/App.tsx', 'utf8');

// 1. Add imports
code = code.replace(
  'import { noteStore } from "../storage/note-store";',
  'import { noteStore } from "../storage/note-store";\nimport { summaryStore } from "../storage/summary-store";\nimport { Summary, SummaryMode } from "../types/summary";'
);

// 2. Add states
code = code.replace(
  'const [notes, setNotes] = useState<Note[]>([]);',
  'const [notes, setNotes] = useState<Note[]>([]);\n  const [summaries, setSummaries] = useState<Summary[]>([]);\n  const [isSummarizing, setIsSummarizing] = useState<boolean>(false);\n  const [showSummaryPanel, setShowSummaryPanel] = useState<boolean>(false);\n  const [selectedSummaryMode, setSelectedSummaryMode] = useState<SummaryMode>("quick");'
);

// 3. Update loadPageData
code = code.replace(
  'const urlNotes = await noteStore.getByUrl(cleanUrl);\n    setNotes(urlNotes.sort((a, b) => b.createdAt - a.createdAt));',
  'const urlNotes = await noteStore.getByUrl(cleanUrl);\n    setNotes(urlNotes.sort((a, b) => b.createdAt - a.createdAt));\n\n    const urlSummaries = await summaryStore.getByUrl(cleanUrl);\n    setSummaries(urlSummaries.sort((a, b) => b.createdAt - a.createdAt));'
);

// 4. Add handleGenerateSummary before handleExtractContent
const handleGenerateSummaryCode = `
  const handleGenerateSummary = () => {
    setIsSummarizing(true);
    if (typeof chrome !== "undefined" && chrome.tabs?.query) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const activeTab = tabs[0];
        if (activeTab?.id) {
          chrome.tabs.sendMessage(activeTab.id, { type: "EXTRACT_CONTENT" }, async (response) => {
            if (chrome.runtime.lastError || !response) {
              setExtractionResult({ title: "Failed", textContent: "Could not communicate with the page. Ensure the page is fully loaded." });
              setIsSummarizing(false);
              return;
            }
            try {
              const res = await fetch("http://localhost:5000/api/summaries", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  url: getCleanUrl(currentUrl),
                  title: response.title || currentTitle,
                  textContent: response.textContent,
                  mode: selectedSummaryMode,
                })
              });
              if (res.ok) {
                const data = await res.json();
                const newSummary = await summaryStore.create({
                  url: getCleanUrl(currentUrl),
                  pageTitle: currentTitle,
                  content: data.content,
                  mode: selectedSummaryMode,
                });
                setSummaries([newSummary, ...summaries]);
                setShowSummaryPanel(false);
              } else {
                setExtractionResult({ title: "Failed", textContent: "Server returned an error." });
              }
            } catch (err) {
              setExtractionResult({ title: "Failed", textContent: "Could not connect to backend server. Make sure it is running on port 5000." });
            }
            setIsSummarizing(false);
          });
        } else {
          setIsSummarizing(false);
        }
      });
    }
  };
`;

code = code.replace(
  'const handleExtractContent = () => {',
  handleGenerateSummaryCode + '\n  const handleExtractContent = () => {'
);

const exactOldBtn = `        <button
          disabled
          className="w-full flex items-center justify-center gap-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 rounded-md py-2 px-3 text-xs font-normal transition-all opacity-80 cursor-not-allowed"
          title="Summarization coming in Phase 8"
        >
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          <span>Summarize Page</span>
        </button>`;

const newSummarizeBtn = `
        <div>
          <button
            onClick={() => setShowSummaryPanel(!showSummaryPanel)}
            className="w-full flex items-center justify-center gap-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 rounded-md py-2 px-3 text-xs font-normal transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            <span>Summarize Page</span>
          </button>
          
          {showSummaryPanel && (
            <div className="mt-2 bg-zinc-900 border border-zinc-800 rounded-md p-3 space-y-3">
              <div className="flex gap-2">
                {(["quick", "detailed", "study", "simple"] as SummaryMode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => setSelectedSummaryMode(m)}
                    className={\`flex-1 py-1.5 px-2 rounded text-[10px] uppercase tracking-wider font-medium transition-colors \${
                      selectedSummaryMode === m
                        ? "bg-blue-600 text-white"
                        : "bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-200"
                    }\`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <button
                onClick={handleGenerateSummary}
                disabled={isSummarizing}
                className="w-full py-1.5 bg-zinc-200 hover:bg-white text-zinc-900 font-medium rounded text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSummarizing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {isSummarizing ? "Generating..." : "Generate"}
              </button>
            </div>
          )}
        </div>
`;

code = code.replace(exactOldBtn, newSummarizeBtn.trim());

// 6. Display summaries in the Recent Items section
const summariesRender = `
            {summaries.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[10px] uppercase text-zinc-500 font-medium">AI Summaries</span>
                {summaries.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setExtractionResult({ title: \`\${item.mode.toUpperCase()} SUMMARY\`, textContent: item.content })}
                    className="bg-zinc-900/90 border border-zinc-800/80 border-l-2 border-l-purple-500 rounded-md p-2 text-xs font-normal cursor-pointer hover:bg-zinc-800 transition-colors"
                  >
                    <p className="text-white font-medium flex items-center gap-1.5 mb-1">
                      <Sparkles className="w-3 h-3 text-purple-400" />
                      {item.mode.charAt(0).toUpperCase() + item.mode.slice(1)} Summary
                    </p>
                    <p className="text-zinc-400 line-clamp-2 font-normal whitespace-pre-wrap">
                      {item.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
`;

code = code.replace(
  '{notes.length > 0 && (',
  summariesRender + '\n            {notes.length > 0 && ('
);

fs.writeFileSync('extension/src/popup/App.tsx', code);
