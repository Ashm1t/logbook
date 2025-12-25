import React, { useRef, useEffect, useState } from 'react';

interface CanvasLayerProps {
    onDataUrlChange: (dataUrl: string | null) => void;
    // If we wanted to load an existing image, we could add a prop here.
    // But for now, we usually sign fresh or just show "Signature Saved".
    // Let's keep it simple: simple signature pad.
}

export function CanvasLayer({ onDataUrlChange }: CanvasLayerProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [hasDrawing, setHasDrawing] = useState(false);

    const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
        setIsDrawing(true);
        draw(e);
    };

    const stopDrawing = () => {
        setIsDrawing(false);
        save();
    };

    const draw = (e: React.MouseEvent | React.TouchEvent) => {
        if (!isDrawing) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const rect = canvas.getBoundingClientRect();
        let x, y;

        if ('touches' in e) {
            x = e.touches[0].clientX - rect.left;
            y = e.touches[0].clientY - rect.top;
        } else {
            x = (e as React.MouseEvent).clientX - rect.left;
            y = (e as React.MouseEvent).clientY - rect.top;
        }

        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.strokeStyle = "black";

        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y);

        if (!hasDrawing) setHasDrawing(true);
    };

    const beginPath = (e: React.MouseEvent | React.TouchEvent) => {
        setIsDrawing(true);
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.beginPath();
        draw(e);
    }

    const clear = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setHasDrawing(false);
        onDataUrlChange(null);
    };

    const save = () => {
        if (!canvasRef.current) return;
        if (hasDrawing) {
            onDataUrlChange(canvasRef.current.toDataURL("image/png"));
        }
    };

    return (
        <div style={{ border: "1px solid #ccc", padding: "0.5rem", backgroundColor: "white" }}>
            <h4>Signature / Drawing</h4>
            <canvas
                ref={canvasRef}
                width={350}
                height={150}
                style={{ border: "1px dashed #999", touchAction: "none" }}
                onMouseDown={beginPath}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={beginPath}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
            />
            <div style={{ marginTop: "0.5rem" }}>
                <button onClick={clear} style={{ fontSize: "0.8rem" }}>Clear</button>
            </div>
        </div>
    );
}
