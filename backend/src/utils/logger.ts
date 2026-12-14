import pino from "pino";

const nodeEnv = process.env.NODE_ENV || "development";
const defaultLevel = nodeEnv === "test" ? "silent" : "info";
const level = process.env.LOG_LEVEL || defaultLevel;

const usePretty = nodeEnv === "development";

export const logger = pino({
  level,
  base: {
    service: "pagegist-backend",
    env: nodeEnv,
  },
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "*.apiKey",
      "*.GROQ_API_KEY",
      "*.DATABASE_URL",
    ],
    censor: "[REDACTED]",
  },
  ...(usePretty
    ? {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:standard",
            ignore: "pid,hostname",
          },
        },
      }
    : {}),
});
