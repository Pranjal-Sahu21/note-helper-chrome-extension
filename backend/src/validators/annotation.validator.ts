import { z } from "zod";

export const anchorSchema = z.object({
  startContainerPath: z.string().min(1),
  endContainerPath: z.string().min(1),
  startOffset: z.number().int().nonnegative(),
  endOffset: z.number().int().nonnegative(),
  exactText: z.string().min(1),
  prefixText: z.string().optional(),
  suffixText: z.string().optional(),
});

export const createAnnotationSchema = z.object({
  url: z.string().url("Valid HTTP/HTTPS URL required"),
  pageTitle: z.string().min(1, "Page title is required"),
  selectedText: z.string().min(1, "Selected text cannot be empty"),
  note: z.string().optional(),
  color: z.enum(["yellow", "green", "blue", "pink"]).default("yellow"),
  anchor: anchorSchema,
});

export const updateAnnotationSchema = z.object({
  note: z.string().optional(),
  color: z.enum(["yellow", "green", "blue", "pink"]).optional(),
});
