import { z } from "zod";

export const createAudioSchema = z.object({
  summaryId: z.string().min(1, "Summary ID is required"),
  duration: z.number().int().nonnegative().max(86400).optional(),
  audioUrl: z.string().url("Valid audio URL required").max(2048).optional(),
});
