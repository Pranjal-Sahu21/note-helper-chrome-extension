import { describe, it, expect } from "vitest";
import { isOriginAllowed } from "../src/config/cors";

describe("CORS Origin Restriction", () => {
  it("allows requests without an Origin header (health checks / server calls)", () => {
    expect(isOriginAllowed(undefined)).toBe(true);
  });

  it("allows valid chrome-extension:// origins", () => {
    expect(
      isOriginAllowed("chrome-extension://abcdefghijklmnopqrstuvwxyzabcdef"),
    ).toBe(true);
  });

  it("blocks malformed chrome-extension:// origins", () => {
    expect(isOriginAllowed("chrome-extension://not-valid")).toBe(false);
  });

  it("allows configured local frontend URL", () => {
    expect(isOriginAllowed("http://localhost:5173")).toBe(true);
  });

  it("blocks arbitrary external website origins", () => {
    expect(isOriginAllowed("https://evil.example.com")).toBe(false);
    expect(isOriginAllowed("http://attacker.io")).toBe(false);
  });
});
