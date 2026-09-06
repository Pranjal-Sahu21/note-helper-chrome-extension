export type SummaryMode = "quick" | "detailed" | "study" | "simple";

export interface Summary {
  id: string;
  url: string;
  pageTitle: string;
  content: string;
  mode: SummaryMode;
  createdAt: number;
}
