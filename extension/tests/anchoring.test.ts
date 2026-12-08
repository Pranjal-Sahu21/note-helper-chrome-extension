import { describe, it, expect, beforeEach } from "vitest";
import {
  createAnchorFromRange,
  restoreRangeFromAnchor,
} from "../src/content/annotations";
import {
  applyHighlight,
  removeHighlightFromDom,
} from "../src/content/highlighting";

describe("Multi-Text-Node & Repeated Text Anchoring", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("creates and restores anchor spanning multiple text nodes", () => {
    document.body.innerHTML =
      '<div id="post"><p>Hello <b>world</b> from PageGist</p></div>';

    const p = document.querySelector("#post p")!;
    const boldText = p.querySelector("b")!.firstChild!;
    const trailingText = p.lastChild!;

    const range = document.createRange();
    range.setStart(boldText, 0);
    range.setEnd(trailingText, 5); // "world from"

    const anchor = createAnchorFromRange(range);
    expect(anchor.exactText).toBe("world from");
    expect(anchor.prefixText).toContain("Hello ");
    expect(anchor.suffixText).toContain("PageGist");

    const restored = restoreRangeFromAnchor(anchor);
    expect(restored).not.toBeNull();
    expect(restored!.toString()).toBe("world from");
  });

  it("restores cross-node text via fallback when DOM paths change", () => {
    document.body.innerHTML =
      '<div id="article"><p>Learn <em>deeply</em> with context today</p></div>';

    const p = document.querySelector("#article p")!;
    const emText = p.querySelector("em")!.firstChild!;
    const trailingText = p.lastChild!;

    const range = document.createRange();
    range.setStart(emText, 0);
    range.setEnd(trailingText, 5); // "deeply with"

    const anchor = createAnchorFromRange(range);
    // Simulate changed DOM structure so primary path fails
    anchor.startContainerPath = "div#nonexistent > p:nth-of-type(99)";
    anchor.endContainerPath = "div#nonexistent > p:nth-of-type(99)";

    const restored = restoreRangeFromAnchor(anchor);
    expect(restored).not.toBeNull();
    expect(restored!.toString()).toBe("deeply with");
  });

  it("disambiguates repeated text using prefix and suffix context", () => {
    document.body.innerHTML = `
      <div id="doc">
        <p>First section mentions React briefly.</p>
        <p>Second section explains React hooks in detail.</p>
        <p>Third section summarizes React performance.</p>
      </div>
    `;

    const secondP = document.querySelectorAll("#doc p")[1];
    const textNode = secondP.firstChild!;
    const idx = textNode.textContent!.indexOf("React");

    const range = document.createRange();
    range.setStart(textNode, idx);
    range.setEnd(textNode, idx + "React".length);

    const anchor = createAnchorFromRange(range);
    // Force fallback search so repeated-text disambiguation is exercised
    anchor.startContainerPath = "#missing";
    anchor.endContainerPath = "#missing";

    const restored = restoreRangeFromAnchor(anchor);
    expect(restored).not.toBeNull();
    expect(restored!.toString()).toBe("React");
    expect(restored!.startContainer).toBe(textNode);
  });

  it("highlights and unwraps selections spanning multiple text nodes", () => {
    document.body.innerHTML =
      '<div id="wrap"><p>Alpha <strong>Beta</strong> Gamma</p></div>';

    const p = document.querySelector("#wrap p")!;
    const firstText = p.firstChild!;
    const lastText = p.lastChild!;

    const range = document.createRange();
    range.setStart(firstText, 0);
    range.setEnd(lastText, 6); // "Alpha Beta Gamma"

    const marks = applyHighlight(range, "blue", "ann_multi_1", true);
    expect(marks.length).toBe(3);
    expect(p.querySelector("strong")).not.toBeNull();
    expect(p.querySelector(".webmind-note-badge")).not.toBeNull();

    const removed = removeHighlightFromDom("ann_multi_1");
    expect(removed).toBe(true);
    expect(p.querySelectorAll("mark").length).toBe(0);
    expect(p.textContent).toBe("Alpha Beta Gamma");
  });
});
