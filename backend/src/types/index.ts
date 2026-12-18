export type AnnotationColor = "yellow" | "green" | "blue" | "pink";

export interface AnnotationAnchorPayload {
  startContainerPath: string;
  endContainerPath: string;
  startOffset: number;
  endOffset: number;
  exactText: string;
  prefixText?: string;
  suffixText?: string;
}

export interface CreateAnnotationDTO {
  url: string;
  pageTitle: string;
  selectedText: string;
  note?: string;
  color?: AnnotationColor;
  anchor: AnnotationAnchorPayload;
}

export interface UpdateAnnotationDTO {
  note?: string;
  color?: AnnotationColor;
}

export interface CreateSummaryDTO {
  url: string;
  title?: string;
  textContent: string;
  mode?: "quick" | "detailed" | "study" | "simple";
}

export interface CreateAudioDTO {
  summaryId: string;
  duration?: number;
  audioUrl?: string;
}
