import { Request, Response, NextFunction } from "express";

/**
 * Middleware that aborts long-running HTTP requests after timeoutMs with 504 Gateway Timeout.
 */
export function requestTimeout(
  timeoutMs: number,
  message = "Request timed out. Please try again.",
) {
  return (req: Request, res: Response, next: NextFunction) => {
    const timer = setTimeout(() => {
      if (!res.headersSent) {
        res.status(504).json({
          error: "Gateway Timeout",
          message,
        });
      }
    }, timeoutMs);

    res.on("finish", () => clearTimeout(timer));
    res.on("close", () => clearTimeout(timer));

    next();
  };
}
