import React, { useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { PdfField } from '../types/Template';
import { PdfOverlayLayer } from './PdfOverlayLayer';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

// Configure worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;

interface PdfViewerProps {
    fileUrl: string;
    fields: PdfField[];
    formData: Record<string, string>;
    onChange: (key: string, value: string) => void;
}

export const PdfViewer: React.FC<PdfViewerProps> = ({ fileUrl, fields, formData, onChange }) => {
    const [numPages, setNumPages] = useState<number>(0);
    const [scale, setScale] = useState(1.2);

    function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
        setNumPages(numPages);
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', backgroundColor: '#555', padding: '20px', overflowY: 'auto' }}>
            <div style={{ marginBottom: '10px', color: 'white' }}>
                Zoom: <button onClick={() => setScale(s => s - 0.1)}>-</button> {Math.round(scale * 100)}% <button onClick={() => setScale(s => s + 0.1)}>+</button>
            </div>

            <Document
                file={fileUrl}
                onLoadSuccess={onDocumentLoadSuccess}
                loading={<div>Loading PDF...</div>}
                error={<div>Failed to load PDF.</div>}
            >
                {Array.from(new Array(numPages), (el, index) => {
                    const pageNumber = index + 1;
                    const pageFields = fields.filter(f => f.pageNumber === pageNumber);

                    return (
                        <div key={pageNumber} style={{ position: 'relative', marginBottom: '20px', boxShadow: '0 4px 8px rgba(0,0,0,0.3)' }}>
                            <Page
                                pageNumber={pageNumber}
                                scale={scale}
                                renderAnnotationLayer={false}
                                renderTextLayer={false}
                            />
                            <PdfOverlayLayer
                                fields={pageFields}
                                formData={formData}
                                onChange={onChange}
                                scale={scale}
                                pageHeight={0} // We rely on backend coords being correct? Or we need actual page height?
                            // Backend DTO has 'htmlTop' which is supposed to be correct relative to unscaled PDF.
                            // PdfOverlayLayer uses top = field.y * scale.
                            // C# logic: 'htmlTop = pageHeight - rect.GetTop()'. 
                            // This assumes 0,0 is Top-Left. 
                            // So we don't need pageHeight here if field.y isn't inverted.
                            />
                        </div>
                    );
                })}
            </Document>
        </div>
    );
};
