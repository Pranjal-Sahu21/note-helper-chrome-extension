export interface Note {
  id: string;
  url?: string;
  pageTitle?: string;
  title?: string;
  content: string;
  annotationId?: string;
  createdAt: number;
  updatedAt: number;
}
