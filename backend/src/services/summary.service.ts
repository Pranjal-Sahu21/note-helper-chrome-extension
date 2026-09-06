import { CreateSummaryDTO } from "../types";

export class SummaryService {
  async generateSummary(data: CreateSummaryDTO) {
    return {
      status: "not_implemented",
      message: "AI summarization is prepared for Phase 8 integration.",
      requestedUrl: data.url,
      requestedMode: data.mode || "quick",
    };
  }

  async getById(id: string) {
    return {
      status: "not_implemented",
      id,
      message: "Summary retrieval will be active in Phase 8.",
    };
  }
}

export const summaryService = new SummaryService();
