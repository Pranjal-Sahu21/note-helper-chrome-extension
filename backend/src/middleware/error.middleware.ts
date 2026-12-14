import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/app-error";
import { logger } from "../utils/logger";

export function errorMiddleware(
  err: Error & { type?: string; status?: number },
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction,
) {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: "Validation Error",
      details: err.flatten().fieldErrors,
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.error,
      message: err.message,
    });
    return;
  }

  if (err?.type === "entity.too.large" || err?.status === 413) {
    res.status(413).json({
      error: "Payload Too Large",
      message: "Request body exceeds the maximum allowed size.",
    });
    return;
  }

  const log = req.log || logger;
  log.error(
    { err, method: req.method, url: req.originalUrl },
    "Unhandled request error",
  );
  res.status(500).json({
    error: "Internal Server Error",
    message: err.message || "An unexpected error occurred",
  });
}
