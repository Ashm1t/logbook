import api from "./client";
import { CreateDraftRequest, PdfDraft } from "../types/Draft";

export async function createDraft(req: CreateDraftRequest): Promise<PdfDraft> {
    const res = await api.post("/api/drafts", req);
    return res.data;
}

export async function getDrafts(templateId: string): Promise<PdfDraft[]> {
    const res = await api.get(`/api/drafts?templateId=${templateId}`);
    return res.data;
}

export async function getDraft(id: string): Promise<PdfDraft> {
    const res = await api.get(`/api/drafts/${id}`);
    return res.data;
}

export async function exportDraft(id: string): Promise<void> {
    await api.post(`/api/drafts/${id}/export`);
}
