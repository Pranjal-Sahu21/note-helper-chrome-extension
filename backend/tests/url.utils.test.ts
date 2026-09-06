import { describe, it, expect } from "vitest";
import { extractDomain, isValidUrl } from "../src/utils/url.utils";

describe("Backend URL Utilities", () => {
  it("should extract clean domain names", () => {
    expect(extractDomain("https://www.github.com/features")).toBe("github.com");
    expect(extractDomain("http://docs.example.org/path?q=1")).toBe(
      "docs.example.org",
    );
  });

  it("should validate HTTP and HTTPS URLs", () => {
    expect(isValidUrl("https://example.com")).toBe(true);
    expect(isValidUrl("http://localhost:5000")).toBe(true);
    expect(isValidUrl("ftp://invalid.com")).toBe(false);
    expect(isValidUrl("not-a-url")).toBe(false);
  });
});
