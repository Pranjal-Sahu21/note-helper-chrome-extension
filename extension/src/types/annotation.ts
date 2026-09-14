export type AnnotationColor = "yellow" | "green" | "blue" | "pink" | "orange";

export interface AnnotationAnchor {
  startContainerPath: string;
  endContainerPath: string;
  startOffset: number;
  endOffset: number;
  exactText: string;
  prefixText?: string;
  suffixText?: string;
}

export interface Annotation {
  id: string;
  url: string;
  pageTitle: string;
  selectedText: string;
  note?: string;
  color: AnnotationColor;
  anchor: AnnotationAnchor;
  createdAt: number;
  updatedAt: number;
}
