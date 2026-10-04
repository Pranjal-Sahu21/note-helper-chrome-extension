const { JSDOM } = require('jsdom');
const { Readability } = require('@mozilla/readability');

const html = \
<html>
<head><title>Test Article</title></head>
<body>
  <nav><ul><li>Home</li><li>About</li></ul></nav>
  <div class="ad">Buy our stuff!</div>
  <article>
    <h1>The Greatest Article Ever</h1>
    <p>By John Doe</p>
    <p>This is the main content of the article. It should be extracted perfectly by Readability while ignoring the nav and the ad.</p>
  </article>
  <footer>Copyright 2026</footer>
</body>
</html>
\;

const dom = new JSDOM(html);
const reader = new Readability(dom.window.document);
const article = reader.parse();

console.log("Title:", article.title);
console.log("Text Content:", article.textContent.trim());