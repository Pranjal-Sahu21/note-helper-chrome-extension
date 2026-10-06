const fs = require('fs');
let code = fs.readFileSync('extension/src/popup/App.tsx', 'utf8');

// Find the disabled button manually
const startIdx = code.indexOf('<button\\n          disabled\\n          className="w-full flex items-center justify-center gap-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300');
if (startIdx !== -1) {
    console.log("Found it!");
} else {
    console.log("Didn't find with \\n, trying regex...");
}

const finalCode = code.replace(
  /<button\s+disabled\s+className="w-full flex items-center justify-center gap-2 bg-blue-600\/20 hover:bg-blue-600\/30 text-blue-300 border border-blue-500\/30 rounded-md py-2 px-3 text-xs font-normal transition-all opacity-80 cursor-not-allowed"\s+title="Summarization coming in Phase 8"\s*>\s*<Sparkles className="w-3.5 h-3.5 text-blue-400" \/>\s*<span>Summarize Page<\/span>\s*<\/button>/,
  `        <div>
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
        </div>`
);

fs.writeFileSync('extension/src/popup/App.tsx', finalCode);
console.log("Done replacing.");
