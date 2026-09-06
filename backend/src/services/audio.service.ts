import { CreateAudioDTO } from "../types";

export class AudioService {
  async generateAudio(data: CreateAudioDTO) {
    return {
      status: "not_implemented",
      message:
        "Text-to-speech audio generation is prepared for Phase 9 integration.",
      summaryId: data.summaryId,
    };
  }

  async getById(id: string) {
    return {
      status: "not_implemented",
      id,
      message: "Audio summary retrieval will be active in Phase 9.",
    };
  }
}

export const audioService = new AudioService();
