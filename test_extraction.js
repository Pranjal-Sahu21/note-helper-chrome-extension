const { JSDOM } = require("jsdom");
const { Readability } = require("@mozilla/readability");

const html = `<html>
<head><title>Test Article</title></head>
<body>
  <nav><ul><li>Home</li><li>About</li></ul></nav>
  <div class="ad">Buy our stuff!</div>
  <article>
    <h1>The Greatest Article Ever</h1>
    <p>By John Doe</p>
    <p>This is the main content of the article. It should be extracted perfectly by Readability while ignoring the nav and the ad.</p>
    <p>We add some more text here to ensure it is considered long enough to be an article by Readability.</p>
    <p>Readability has some heuristics that ignore very short content. So we just add a bit more text here.</p>
    <p>Even more text here to be completely sure. Sometimes it wants around 150-200 characters.</p>
  </article>
  <footer>Copyright 2026</footer>
</body>
</html>`;

const dom = new JSDOM(html);
const documentClone = dom.window.document.cloneNode(true);
const reader = new Readability(documentClone, {
  keepClasses: false,
  debug: false,
});
const article = reader.parse();

console.log("Title: " + article.title);
console.log("Byline: " + article.byline);
console.log("Content: " + article.textContent.trim());

