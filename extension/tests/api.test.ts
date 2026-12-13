import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { ApiError, generateSummary, getApiBaseUrl } from "../src/lib/api";
import { DEFAULT_API_URL, STORAGE_KEYS } from "../src/config/constants";
import { resetCachedClientIdForTests } from "../src/storage/client-id";

describe("API Configuration & Client", () => {
  beforeEach(() => {
    localStorage.clear();
    resetCachedClientIdForTests();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("falls back to DEFAULT_API_URL when no custom apiUrl is saved", async () => {
    const baseUrl = await getApiBaseUrl();
    expect(baseUrl).toBe(DEFAULT_API_URL);
  });

  it("uses configured apiUrl from settings and strips trailing slashes", async () => {
    localStorage.setItem(
      STORAGE_KEYS.SETTINGS,
      JSON.stringify({ apiUrl: "http://localhost:5000/api///" }),
    );
    const baseUrl = await getApiBaseUrl();
    expect(baseUrl).toBe("http://localhost:5000/api");
  });

  it("ignores invalid or non-HTTPS remote apiUrl values and falls back to DEFAULT_API_URL", async () => {
    localStorage.setItem(
      STORAGE_KEYS.SETTINGS,
      JSON.stringify({ apiUrl: "http://evil.example.com/api" }),
    );
    expect(await getApiBaseUrl()).toBe(DEFAULT_API_URL);

    localStorage.setItem(
      STORAGE_KEYS.SETTINGS,
      JSON.stringify({ apiUrl: "javascript:alert(1)" }),
    );
    expect(await getApiBaseUrl()).toBe(DEFAULT_API_URL);
  });

  it("sends x-client-id and throws ApiError with server message on failure", async () => {
    localStorage.setItem(
      STORAGE_KEYS.SETTINGS,
      JSON.stringify({ apiUrl: "http://localhost:5000/api" }),
    );

    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      statusText: "Too Many Requests",
      text: async () => JSON.stringify({ message: "Rate limit exceeded" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      generateSummary({
        url: "https://example.com",
        title: "Example",
        textContent: "Some page content",
        mode: "quick",
      }),
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 429,
      message: "Rate limit exceeded",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, init] = fetchMock.mock.calls[0];
    expect(calledUrl).toBe("http://localhost:5000/api/summaries");
    expect((init as RequestInit).headers).toMatchObject({
      "Content-Type": "application/json",
      "x-client-id": expect.any(String),
    });
  });
});
