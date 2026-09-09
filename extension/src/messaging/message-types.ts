import { SummaryMode } from "../types/summary";

export type MessageType =
  | "GET_PAGE_INFO"
  | "GET_SELECTION"
  | "CREATE_HIGHLIGHT"
  | "DELETE_HIGHLIGHT"
  | "CREATE_NOTE"
  | "GET_ANNOTATIONS"
  | "RESTORE_ANNOTATIONS"
  | "SUMMARIZE_PAGE"
  | "GENERATE_AUDIO";

export interface GetPageInfoPayload {
  url: string;
  title: string;
}

export interface CreateHighlightPayload {
  selectedText: string;
  color?: string;
  note?: string;
}

export interface DeleteHighlightPayload {
  id: string;
}

export interface CreateNotePayload {
  content: string;
  title?: string;
  annotationId?: string;
}

export interface SummarizePagePayload {
  mode: SummaryMode;
}

export interface MessageRequest<T = unknown> {
  type: MessageType;
  payload?: T;
}

export interface MessageResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}
