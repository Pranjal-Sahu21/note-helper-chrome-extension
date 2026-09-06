import { MessageRequest, MessageResponse } from "./message-types";

export class ChromeMessagingService {
  private isChromeMessagingAvailable(): boolean {
    return (
      typeof chrome !== "undefined" && typeof chrome.runtime !== "undefined"
    );
  }

  async sendToBackground<TRes = unknown, TReq = unknown>(
    message: MessageRequest<TReq>,
  ): Promise<MessageResponse<TRes>> {
    if (!this.isChromeMessagingAvailable() || !chrome.runtime.sendMessage) {
      return {
        success: false,
        error: "Chrome runtime messaging unavailable in this context",
      };
    }

    return new Promise((resolve) => {
      chrome.runtime.sendMessage(message, (response: MessageResponse<TRes>) => {
        if (chrome.runtime.lastError) {
          resolve({
            success: false,
            error: chrome.runtime.lastError.message,
          });
        } else {
          resolve(response || { success: true });
        }
      });
    });
  }

  async sendToTab<TRes = unknown, TReq = unknown>(
    tabId: number,
    message: MessageRequest<TReq>,
  ): Promise<MessageResponse<TRes>> {
    if (!this.isChromeMessagingAvailable() || !chrome.tabs?.sendMessage) {
      return {
        success: false,
        error: "Chrome tabs messaging unavailable in this context",
      };
    }

    return new Promise((resolve) => {
      chrome.tabs.sendMessage(
        tabId,
        message,
        (response: MessageResponse<TRes>) => {
          if (chrome.runtime.lastError) {
            resolve({
              success: false,
              error: chrome.runtime.lastError.message,
            });
          } else {
            resolve(response || { success: true });
          }
        },
      );
    });
  }
}

export const messaging = new ChromeMessagingService();
