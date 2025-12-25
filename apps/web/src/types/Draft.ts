export interface PdfDraft {
  id: string;
  templateId: string;
  version: number;
  formData: Record<string, any>;
  hasDrawing: boolean;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface CreateDraftRequest {
  templateId: string;
  formData: Record<string, any>;
  drawingDataUrl?: string;
}
