const fs = require('fs');
let code = fs.readFileSync('extension/src/popup/App.tsx', 'utf8');

const target = `              } else {
                setExtractionResult({ title: "Failed", textContent: "Server returned an error." });
              }`;

const replacement = `              } else {
                let errorMsg = "Server returned an error.";
                try {
                  const errorData = await res.json();
                  if (errorData?.message) errorMsg = errorData.message;
                } catch (e) {}
                setExtractionResult({ title: "Generation Failed", textContent: errorMsg });
              }`;

if (code.includes(target)) {
    code = code.replace(target, replacement);
    fs.writeFileSync('extension/src/popup/App.tsx', code);
    console.log("Replaced successfully!");
} else {
    console.log("Could not find target block in App.tsx!");
}
