const fs = require('fs');
let content = fs.readFileSync('extension/src/popup/App.tsx', 'utf8');

// Replace the garbled emoji or plain emoji with the Lucide icon
content = content.replace(/ðŸ“\s*/g, '');
content = content.replace(/📝\s*/g, '');

// Also let's ensure we use the FileText icon.
// The notes section:
// <p className="text-zinc-300 line-clamp-2 font-normal">
//   {truncateText(item.content, 80)}
// </p>
// We'll replace it with a flex box with FileText

fs.writeFileSync('extension/src/popup/App.tsx', content);