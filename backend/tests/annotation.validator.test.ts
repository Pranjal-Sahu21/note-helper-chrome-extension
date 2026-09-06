import { describe, it, expect } from "vitest";
import { createAnnotationSchema } from "../src/validators/annotation.validator";

describe("Backend Annotation Validator Schema", () => {
  it("should validate a correct annotation payload", () => {
    const validData = {
      url: "https://example.com/article",
      pageTitle: "Example Article",
      selectedText: "Important article excerpt",
      color: "green",
      anchor: {
        startContainerPath: "p:nth-of-type(1)",
        endContainerPath: "p:nth-of-type(1)",
        startOffset: 0,
        endOffset: 24,
        exactText: "Important article excerpt",
      },
    };

    const parsed = createAnnotationSchema.safeParse(validData);
    expect(parsed.success).toBe(true);
  });

  it("should reject payloads with invalid URLs or missing anchor text", () => {
    const invalidData = {
      url: "invalid-url-string",
      pageTitle: "Example",
      selectedText: "",
      anchor: {
        startContainerPath: "",
        endContainerPath: "",
        startOffset: -1,
        endOffset: 0,
        exactText: "",
      },
    };

    const parsed = createAnnotationSchema.safeParse(invalidData);
    expect(parsed.success).toBe(false);
  });
});
