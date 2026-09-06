import { describe, it, expect } from "vitest";
import { ChromeMessagingService } from "../src/messaging/chrome-messaging";

describe("Extension Chrome Messaging Utility", () => {
  it("should handle environments without Chrome runtime gracefully", async () => {
    const messaging = new ChromeMessagingService();
    const result = await messaging.sendToBackground({
      type: "GET_PAGE_INFO",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("unavailable");
  });
});
