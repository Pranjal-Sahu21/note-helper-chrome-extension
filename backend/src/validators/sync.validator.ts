import { z } from "zod";

const syncAnnotationSchema = z.object({
  url: z.string().url().max(2048),
  pageTitle: z.string().max(300).optional().default(""),
  selectedText: z.string().min(1).max(20000),
  note: z.string().max(10000).optional(),
  color: z.enum(["yellow", "green", "blue", "pink", "orange"]).default("yellow"),
  anchor: z.record(z.unknown()),
  createdAt: z.number().optional(),
});

const syncNoteSchema = z.object({
  url: z.string().max(2048).optional(),
  pageTitle: z.string().max(300).optional(),
  title: z.string().max(300).optional(),
  content: z.string().min(1).max(20000),
  createdAt: z.number().optional(),
});

const syncSummarySchema = z.object({
  url: z.string().url().max(2048),
  pageTitle: z.string().max(300).optional(),
  content: z.string().min(1).max(50000),
  mode: z.enum(["quick", "detailed", "study", "simple"]).default("quick"),
  createdAt: z.number().optional(),
});

export const syncPayloadSchema = z.object({
  annotations: z.array(syncAnnotationSchema).max(500).default([]),
  notes: z.array(syncNoteSchema).max(500).default([]),
  summaries: z.array(syncSummarySchema).max(500).default([]),
});

export type SyncPayloadDTO = z.infer<typeof syncPayloadSchema>;
