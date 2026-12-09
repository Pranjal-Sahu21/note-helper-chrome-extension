import { MessageRequest, MessageResponse } from "../messaging/message-types";

console.log("[PageGist] Service worker initialized.");

chrome.runtime.onInstalled.addListener(() => {
  console.log("[PageGist] Extension installed successfully.");
});

chrome.runtime.onMessage.addListener(
  (
    message: MessageRequest,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response: MessageResponse) => void,
  ) => {
    console.log(
      "[PageGist SW] Received message:",
      message.type,
      "from tab:",
      sender.tab?.id,
    );

    switch (message.type) {
      case "GET_PAGE_INFO":
        sendResponse({
          success: true,
          data: {
            url: sender.tab?.url || "",
            title: sender.tab?.title || "",
          },
        });
        break;

      default:
        sendResponse({
          success: true,
          data: { status: "received", type: message.type },
        });
        break;
    }

    return true; // Keep response channel open for async handlers
  },
);
