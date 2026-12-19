import { z } from "zod";

export const createAudioSchema = z.object({
  summaryId: z.string().min(1, "Summary ID is required"),
  duration: z.number().int().nonnegative().max(86400).optional(),
  audioUrl: z.string().url("Valid audio URL required").max(2048).optional(),
});

export const synthesizeAudioSchema = z.object({
  content: z
    .string()
    .min(1, "Summary content is required")
    .max(30000, "Content exceeds maximum length for audio synthesis"),
});
