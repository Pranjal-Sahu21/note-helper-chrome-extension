import { z } from "zod";

export const createSummarySchema = z.object({
  url: z.string().url("Valid URL required"),
  mode: z.enum(["quick", "detailed", "study", "simple"]).default("quick"),
});
