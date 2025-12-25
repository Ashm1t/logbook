export interface PdfTemplate {
    id: string;
    title: string;
    collegeName?: string;
    originalFileName: string;
    createdAtUtc: string;
}

export interface PdfField {
    name: string;
    pageNumber: number;
    x: number;
    y: number;
    width: number;
    height: number;
}
