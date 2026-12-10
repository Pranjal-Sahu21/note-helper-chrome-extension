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
    expect(p.querySelector(".pagegist-note-badge")).not.toBeNull();

    const removed = removeHighlightFromDom("ann_multi_1");
    expect(removed).toBe(true);
    expect(p.querySelectorAll("mark").length).toBe(0);
    expect(p.textContent).toBe("Alpha Beta Gamma");
  });

  it("handles adjacent highlights without nesting or shifting offsets", () => {
    document.body.innerHTML = '<div id="adj"><p>Hello world</p></div>';
    const p = document.querySelector("#adj p")!;
    const textNode = p.firstChild!;

    // Capture anchors before mutating DOM (or sequentially)
    const r1 = document.createRange();
    r1.setStart(textNode, 0);
    r1.setEnd(textNode, 6); // "Hello "
    const a1 = createAnchorFromRange(r1);

    applyHighlight(r1, "yellow", "adj_1");

    // Second adjacent highlight right after "Hello "
    const secondText = p.lastChild!;
    const r2 = document.createRange();
    r2.setStart(secondText, 0);
    r2.setEnd(secondText, 5); // "world"
    const a2 = createAnchorFromRange(r2);
    expect(a2.startOffset).toBe(6);
    expect(a2.endOffset).toBe(11);

    applyHighlight(r2, "green", "adj_2");

    // Simulate reload and restore both adjacent highlights
    document.body.innerHTML = '<div id="adj"><p>Hello world</p></div>';
    const restored1 = restoreRangeFromAnchor(a1)!;
    expect(restored1.toString()).toBe("Hello ");
    applyHighlight(restored1, "yellow", "adj_1");

    const restored2 = restoreRangeFromAnchor(a2)!;
    expect(restored2.toString()).toBe("world");
    applyHighlight(restored2, "green", "adj_2");

    const mark1 = document.querySelector('mark[data-pagegist-id="adj_1"]')!;
    const mark2 = document.querySelector('mark[data-pagegist-id="adj_2"]')!;
    expect(mark1.textContent).toBe("Hello ");
    expect(mark2.textContent).toBe("world");
    // Adjacent marks must not be nested inside each other
    expect(mark1.contains(mark2)).toBe(false);
    expect(mark2.contains(mark1)).toBe(false);

    removeHighlightFromDom("adj_1");
    expect(document.querySelectorAll('mark[data-pagegist-id="adj_1"]').length).toBe(0);
    expect(document.querySelector('mark[data-pagegist-id="adj_2"]')!.textContent).toBe("world");
  });

  it("handles partially overlapping highlights on restore and removal", () => {
    document.body.innerHTML = '<div id="ov"><p>Hello world from PageGist</p></div>';
    const p = document.querySelector("#ov p")!;
    const textNode = p.firstChild!;

    const r1 = document.createRange();
    r1.setStart(textNode, 0);
    r1.setEnd(textNode, 11); // "Hello world"
    const a1 = createAnchorFromRange(r1);

    const r2 = document.createRange();
    r2.setStart(textNode, 6);
    r2.setEnd(textNode, 16); // "world from"
    const a2 = createAnchorFromRange(r2);

    // Simulate reload and restore both overlapping highlights
    const restored1 = restoreRangeFromAnchor(a1)!;
    expect(restored1.toString()).toBe("Hello world");
    applyHighlight(restored1, "yellow", "ov_1");

    const restored2 = restoreRangeFromAnchor(a2)!;
    expect(restored2.toString()).toBe("world from");
    applyHighlight(restored2, "blue", "ov_2");

    expect(p.textContent).toBe("Hello world from PageGist");
    expect(document.querySelectorAll('mark[data-pagegist-id="ov_2"]').length).toBe(2);

    // Removing the first highlight leaves the second highlight's text intact
    removeHighlightFromDom("ov_1");
    const remainingOv2 = Array.from(
      document.querySelectorAll('mark[data-pagegist-id="ov_2"]'),
    )
      .map((el) => el.textContent)
      .join("");
    expect(remainingOv2).toBe("world from");
  });

  it("handles nested overlapping highlights (inner then outer)", () => {
    document.body.innerHTML = '<div id="nest"><p>Alpha Beta Gamma</p></div>';
    const p = document.querySelector("#nest p")!;
    const textNode = p.firstChild!;

    const rInner = document.createRange();
    rInner.setStart(textNode, 6);
    rInner.setEnd(textNode, 10); // "Beta"
    const aInner = createAnchorFromRange(rInner);

    const rOuter = document.createRange();
    rOuter.setStart(textNode, 0);
    rOuter.setEnd(textNode, 16); // "Alpha Beta Gamma"
    const aOuter = createAnchorFromRange(rOuter);

    const restoredInner = restoreRangeFromAnchor(aInner)!;
    applyHighlight(restoredInner, "pink", "nest_inner");

    const restoredOuter = restoreRangeFromAnchor(aOuter)!;
    expect(restoredOuter.toString()).toBe("Alpha Beta Gamma");
    applyHighlight(restoredOuter, "orange", "nest_outer");

    expect(p.textContent).toBe("Alpha Beta Gamma");

    // Removing outer highlight preserves inner highlight
    removeHighlightFromDom("nest_outer");
    expect(document.querySelectorAll('mark[data-pagegist-id="nest_outer"]').length).toBe(0);
    expect(document.querySelector('mark[data-pagegist-id="nest_inner"]')!.textContent).toBe("Beta");
  });

  describe("Page Modifications & Missing Content", () => {
    it("restores highlight when new elements are inserted above it (shifted DOM path)", () => {
      document.body.innerHTML = `
        <main id="content">
          <p>Target sentence for PageGist highlight.</p>
        </main>
      `;

      const p = document.querySelector("#content p")!;
      const textNode = p.firstChild!;
      const idx = textNode.textContent!.indexOf("PageGist highlight");

      const range = document.createRange();
      range.setStart(textNode, idx);
      range.setEnd(textNode, idx + "PageGist highlight".length);
      const anchor = createAnchorFromRange(range);

      // Modify page: insert banner + extra paragraph above the target
      const main = document.querySelector("#content")!;
      const banner = document.createElement("p");
      banner.textContent = "Breaking announcement banner inserted above.";
      main.insertBefore(banner, p);

      const restored = restoreRangeFromAnchor(anchor);
      expect(restored).not.toBeNull();
      expect(restored!.toString()).toBe("PageGist highlight");
    });

    it("restores highlight when text is inserted before it in the same paragraph (shifted offsets)", () => {
      document.body.innerHTML =
        '<div id="edit"><p>Original intro and key takeaway here.</p></div>';

      const p = document.querySelector("#edit p")!;
      const textNode = p.firstChild!;
      const idx = textNode.textContent!.indexOf("key takeaway");

      const range = document.createRange();
      range.setStart(textNode, idx);
      range.setEnd(textNode, idx + "key takeaway".length);
      const anchor = createAnchorFromRange(range);

      // Modify paragraph text before the highlight
      p.textContent = "Updated longer prefix before Original intro and key takeaway here.";

      const restored = restoreRangeFromAnchor(anchor);
      expect(restored).not.toBeNull();
      expect(restored!.toString()).toBe("key takeaway");
    });

    it("returns null cleanly when highlighted content is missing or deleted", () => {
      document.body.innerHTML =
        '<div id="gone"><p>This paragraph will be removed later.</p></div>';

      const p = document.querySelector("#gone p")!;
      const range = document.createRange();
      range.setStart(p.firstChild!, 5);
      range.setEnd(p.firstChild!, 14); // "paragraph"
      const anchor = createAnchorFromRange(range);

      // Remove the paragraph completely
      p.remove();

      const restored = restoreRangeFromAnchor(anchor);
      expect(restored).toBeNull();
    });

    it("returns null instead of false-positive matching when content at old offset is replaced or truncated", () => {
      document.body.innerHTML =
        '<div id="rep"><p>Important architecture overview for the system.</p></div>';

      const p = document.querySelector("#rep p")!;
      const range = document.createRange();
      range.setStart(p.firstChild!, 0);
      range.setEnd(p.firstChild!, 31); // "Important architecture overview"
      const anchor = createAnchorFromRange(range);

      // Replace with a truncated fragment ("Important") + unrelated text
      p.textContent = "Important note only.";

      const restored = restoreRangeFromAnchor(anchor);
      expect(restored).toBeNull();
    });

    it("returns null safely when document.body is empty", () => {
      document.body.innerHTML = "";
      const restored = restoreRangeFromAnchor({
        startContainerPath: "p:nth-of-type(1)",
        endContainerPath: "p:nth-of-type(1)",
        startOffset: 0,
        endOffset: 10,
        exactText: "Missing text",
      });
      expect(restored).toBeNull();
    });
  });
});
