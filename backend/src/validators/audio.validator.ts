import { z } from "zod";

export const createAudioSchema = z.object({
  summaryId: z.string().min(1, "Summary ID is required"),
});
