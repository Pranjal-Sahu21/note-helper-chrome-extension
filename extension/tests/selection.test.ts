import { describe, it, expect } from "vitest";
import { getDomPath } from "../src/content/selection";
import { createAnchorFromRange } from "../src/content/annotations";

describe("Phase 2 — Selection & Anchoring Engine", () => {
  it("should generate valid DOM selector paths", () => {
    const div = document.createElement("div");
    div.id = "main-container";
    const p = document.createElement("p");
    div.appendChild(p);
    document.body.appendChild(div);

    const path = getDomPath(p);
    expect(path).toContain("main-container");
    expect(path).toContain("p");

    document.body.removeChild(div);
  });

  it("should generate AnnotationAnchor from Range", () => {
    const p = document.createElement("p");
    p.textContent =
      "PageGist transforms the web into your personal knowledge base.";
    document.body.appendChild(p);

    const range = document.createRange();
    range.setStart(p.firstChild!, 0);
    range.setEnd(p.firstChild!, 8); // "PageGist"

    const anchor = createAnchorFromRange(range);

    expect(anchor.exactText).toBe("PageGist");
    expect(anchor.startOffset).toBe(0);
    expect(anchor.endOffset).toBe(8);
    expect(anchor.startContainerPath).toBeDefined();

    document.body.removeChild(p);
  });
});
