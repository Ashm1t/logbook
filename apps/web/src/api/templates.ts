import { PdfTemplate, PdfField } from "../types/Template";
import client from "./client";

export const getTemplates = async (): Promise<PdfTemplate[]> => {
  const res = await client.get<PdfTemplate[]>("/api/templates");
  return res.data;
};

export const uploadTemplate = async (file: File, title: string, collegeName: string): Promise<PdfTemplate> => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("title", title);
  formData.append("collegeName", collegeName);

  const res = await client.post<PdfTemplate>("/api/templates", formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return res.data;
};

export const getTemplateFileUrl = (id: string) => {
  return `${client.defaults.baseURL || ""}/api/templates/${id}/file`;
};

export const getTemplateFields = async (id: string): Promise<PdfField[]> => {
  const res = await client.get<PdfField[]>(`/api/templates/${id}/fields`);
  return res.data;
};
