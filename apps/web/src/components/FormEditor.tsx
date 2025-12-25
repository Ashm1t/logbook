import React, { useState } from 'react';

interface FormEditorProps {
    formData: Record<string, any>;
    onChange: (newData: Record<string, any>) => void;
}

export function FormEditor({ formData, onChange }: FormEditorProps) {
    const [newKey, setNewKey] = useState("");

    const handleValueChange = (key: string, value: string) => {
        onChange({
            ...formData,
            [key]: value
        });
    };

    const handleAddKey = () => {
        if (newKey && !formData.hasOwnProperty(newKey)) {
            onChange({ ...formData, [newKey]: "" });
            setNewKey("");
        }
    };

    const handleDeleteKey = (key: string) => {
        const next = { ...formData };
        delete next[key];
        onChange(next);
    };

    return (
        <div style={{ padding: "1rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
            <h3>Form Data</h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                {Object.entries(formData).map(([key, val]) => (
                    <div key={key} style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                        <label style={{ flex: 1, fontWeight: "bold" }}>{key}</label>
                        <input
                            type="text"
                            value={val as string}
                            onChange={(e) => handleValueChange(key, e.target.value)}
                            style={{ flex: 2, padding: "0.25rem" }}
                        />
                        <button onClick={() => handleDeleteKey(key)} style={{ color: "red" }}>X</button>
                    </div>
                ))}
            </div>

            <div style={{ borderTop: "1px solid #ccc", paddingTop: "1rem", marginTop: "1rem" }}>
                <h4>Add Field</h4>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                    <input
                        type="text"
                        placeholder="Field Name (e.g. Student Name)"
                        value={newKey}
                        onChange={(e) => setNewKey(e.target.value)}
                        style={{ flex: 1 }}
                    />
                    <button onClick={handleAddKey} disabled={!newKey}>Add</button>
                </div>
            </div>
        </div>
    );
}
