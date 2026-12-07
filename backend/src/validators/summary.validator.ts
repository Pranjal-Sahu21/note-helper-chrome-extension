import { z } from "zod";
import { env } from "../config/env";

export const createSummarySchema = z.object({
  url: z.string().url("Valid URL required").max(2048, "URL is too long"),
  title: z.string().max(300, "Title is too long").optional(),
  textContent: z
    .string()
    .min(10, "Content is too short for summarization")
    .max(
      env.AI_MAX_INPUT_CHARS,
      `Content exceeds maximum limit of ${env.AI_MAX_INPUT_CHARS.toLocaleString()} characters`,
    ),
  mode: z.enum(["quick", "detailed", "study", "simple"]).default("quick"),
});
