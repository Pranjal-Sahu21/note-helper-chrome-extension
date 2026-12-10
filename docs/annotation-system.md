# Annotation System & Anchoring — PageGist

## Why Simple Offsets Fail

In web browsers, naive text anchoring based purely on simple character indices fails reliably:

```ts
// DO NOT DEPEND SOLELY ON THIS:
startCharacter = 120;
endCharacter = 160;
```

Dynamic web pages change layout frequently due to:

- Responsive layout shifts
- Ad loading / dynamic DOM inserts
- Personalized content changes
- Third-party script modifications

If a page prepends a single header or ad block, all global character offsets break, resulting in broken highlights or misplaced annotations.

---

## Robust Multi-Strategy Anchoring Model

To ensure highlights survive DOM mutations and minor webpage re-renders, PageGist anchors utilize a multi-factor `AnnotationAnchor`:

```ts
export interface AnnotationAnchor {
  // 1. Structural DOM Path
  startContainerPath: string; // e.g. "body > main > article:nth-of-type(1) > p:nth-of-type(3)"
  endContainerPath: string;

  // 2. Relative offsets within target DOM node
  startOffset: number;
  endOffset: number;

  // 3. Exact selected text
  exactText: string;

  // 4. Surrounding context (Fuzzy text match fallback)
  prefixText?: string; // 30 characters preceding selection
  suffixText?: string; // 30 characters following selection
}
```

---

## Restoration Fallback Pipeline

When re-locating an annotation upon page re-navigation:

1. **Primary Strategy (DOM Path)**: Traverses `startContainerPath` and matches `startOffset` / `endOffset`.
2. **Secondary Strategy (Exact Text + Context Match)**: If DOM path changed, searches text content matching `prefixText + exactText + suffixText`.
3. **Tertiary Strategy (Fuzzy Match)**: Locates `exactText` within nearest sibling paragraph container.
