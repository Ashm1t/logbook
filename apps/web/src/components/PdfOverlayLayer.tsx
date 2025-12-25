import React from 'react';
import { PdfField } from '../types/Template';

interface PdfOverlayLayerProps {
    fields: PdfField[];
    formData: Record<string, string>;
    onChange: (key: string, value: string) => void;
    scale: number;
    pageHeight: number; // Original page height from backend or PDF
}

export const PdfOverlayLayer: React.FC<PdfOverlayLayerProps> = ({ fields, formData, onChange, scale, pageHeight }) => {
    return (
        <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none', // Let clicks pass through to PDF if needed, but inputs need events
            zIndex: 10
        }}>
            {fields.map((field) => {
                const val = formData[field.name] || "";

                // Style calculation
                const style: React.CSSProperties = {
                    position: 'absolute',
                    left: `${field.x * scale}px`,
                    top: `${field.y * scale}px`, // Backend already sent htmlTop
                    width: `${field.width * scale}px`,
                    height: `${field.height * scale}px`,
                    backgroundColor: 'rgba(255, 255, 0, 0.1)', // Light yellow highlight
                    border: '1px solid #ccc',
                    fontSize: `${12 * scale}px`,
                    pointerEvents: 'auto', // Enable interaction
                    padding: '2px'
                };

                return (
                    <input
                        key={field.name}
                        type="text"
                        value={val}
                        onChange={(e) => onChange(field.name, e.target.value)}
                        style={style}
                        title={field.name}
                    />
                );
            })}
        </div>
    );
};
