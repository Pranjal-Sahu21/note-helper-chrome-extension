export interface Note {
  id: string;
  url?: string;
  title?: string;
  content: string;
  annotationId?: string;
  createdAt: number;
  updatedAt: number;
}
