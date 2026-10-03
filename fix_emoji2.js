const fs = require('fs');
let content = fs.readFileSync('extension/src/popup/App.tsx', 'utf8');

// Replace ? {truncateText or ? {item.note
content = content.replace(/\?\s*\{/g, '{');
// It seems there might be "dY\"? " or something based on earlier outputs.
// Let's just explicitly fix the notes blocks

content = content.replace(/<p className="text-zinc-300 line-clamp-2 font-normal">\s*[\s\S]*?\{truncateText\(item\.content,\s*80\)\}\s*<\/p>/g,
  '<p className="text-zinc-300 line-clamp-2 font-normal flex gap-1 items-center">\n                  <FileText className="w-3 h-3 text-blue-400" /> {truncateText(item.content, 80)}\n                </p>'
);

content = content.replace(/<p className="text-\[11px\] text-blue-300 mt-1 font-normal">\s*[\s\S]*?\{item\.note\}\s*<\/p>/g,
  '<p className="text-[11px] text-blue-300 mt-1 font-normal flex gap-1 items-center">\n                    <FileText className="w-3 h-3" /> {item.note}\n                  </p>'
);

fs.writeFileSync('extension/src/popup/App.tsx', content);