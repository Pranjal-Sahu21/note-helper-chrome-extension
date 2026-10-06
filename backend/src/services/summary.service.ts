import { CreateSummaryDTO } from "../types";
import { summarizeContent, SummaryMode } from "../ai/llm/gemini";

export class SummaryService {
  async generateSummary(data: CreateSummaryDTO) {
    const { url, title, textContent, mode = "quick" } = data;

    const summaryMarkdown = await summarizeContent(title || "", textContent, mode as SummaryMode);

    return {
      id: `backend_sum_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      url,
      title,
      mode,
      content: summaryMarkdown,
      createdAt: Date.now(),
    };
  }

  async getById(id: string) {
    return { status: "not_implemented", id, message: "Summary retrieval will be active in Phase 8." };
  }
}

export const summaryService = new SummaryService();
