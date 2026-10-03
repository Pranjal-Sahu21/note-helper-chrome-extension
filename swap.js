const fs = require('fs');
const content = fs.readFileSync('extension/src/popup/App.tsx', 'utf8');

const annStart = content.indexOf('{annotations.length > 0 && (');
const annEnd = content.indexOf(')}', content.indexOf('))} // end map', annStart)); // actually let's use regex or split
// The safest way is a regex matching both blocks.

const regex = /(\{annotations\.length > 0 && \([\s\S]*?\}\)\n\s*\}\)\n\s*<\/div>\n\s*\)\})([\s\S]*?)(\{notes\.length > 0 && \([\s\S]*?\}\)\n\s*\}\)\n\s*<\/div>\n\s*\)\})/;
// That's too fragile. Let's just find exactly where "{annotations.length > 0 && (" starts and where "{notes.length > 0 && (" starts.

const lines = content.split('\n');
let annStartIdx = -1;
let annEndIdx = -1;
let noteStartIdx = -1;
let noteEndIdx = -1;

for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('{annotations.length > 0 && (')) annStartIdx = i;
  if (lines[i].includes('{notes.length > 0 && (')) noteStartIdx = i;
}

// Find their respective ends
let openBrackets = 0;
for(let i = annStartIdx; i < lines.length; i++) {
  openBrackets += (lines[i].match(/\{/g) || []).length;
  openBrackets -= (lines[i].match(/\}/g) || []).length;
  if(openBrackets === 0) { annEndIdx = i; break; }
}

openBrackets = 0;
for(let i = noteStartIdx; i < lines.length; i++) {
  openBrackets += (lines[i].match(/\{/g) || []).length;
  openBrackets -= (lines[i].match(/\}/g) || []).length;
  if(openBrackets === 0) { noteEndIdx = i; break; }
}

const annBlock = lines.slice(annStartIdx, annEndIdx + 1).join('\n');
const noteBlock = lines.slice(noteStartIdx, noteEndIdx + 1).join('\n');

const newContent = content.replace(annBlock + '\n\n' + noteBlock, noteBlock + '\n\n' + annBlock);

fs.writeFileSync('extension/src/popup/App.tsx', newContent);