import { z } from "zod";

export const createSummarySchema = z.object({
  url: z.string().url("Valid URL required"),
  title: z.string().optional(),
  textContent: z.string().min(10, "Content is too short for summarization"),
  mode: z.enum(["quick", "detailed", "study", "simple"]).default("quick"),
});
