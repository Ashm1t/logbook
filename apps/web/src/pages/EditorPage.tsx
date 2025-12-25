import { useParams, Link } from "react-router-dom";
import { getTemplateFileUrl, getTemplateFields } from "../api/templates";
import { FormEditor } from "../components/FormEditor";
import { CanvasLayer } from "../components/CanvasLayer";
import { PdfViewer } from "../components/PdfViewer";
import { useEffect, useState } from "react";
import { createDraft, getDrafts, getDraft, exportDraft } from "../api/drafts";
import { PdfField } from "../types/Template";

export default function EditorPage() {
  const { templateId } = useParams<{ templateId: string }>();
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [fields, setFields] = useState<PdfField[]>([]);
  const [drawingDataUrl, setDrawingDataUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [showDownload, setShowDownload] = useState(false);

  useEffect(() => {
    if (templateId) {
      loadLatestDraft(templateId);
    }
  }, [templateId]);

  const loadLatestDraft = async (tid: string) => {
    try {
      // 1. Load Fields (Coordinates)
      let templateFields: PdfField[] = [];
      try {
        templateFields = await getTemplateFields(tid);
        setFields(templateFields);
      } catch (e) {
        console.error("Failed to load template fields", e);
      }

      // 2. Load Draft
      const drafts = await getDrafts(tid);
      let data: Record<string, any> = {};
      let currentDraftId = null;

      if (drafts.length > 0) {
        const latest = drafts[0];
        const detail = await getDraft(latest.id);
        data = detail.formData || {};
        currentDraftId = latest.id;
      }

      // Initialize missing keys with empty string to ensure controlled inputs
      if (templateFields.length > 0) {
        templateFields.forEach(f => {
          if (!data.hasOwnProperty(f.name)) {
            data[f.name] = "";
          }
        });
      }

      setFormData(data);
      if (currentDraftId) setDraftId(currentDraftId);

    } catch (err) {
      console.error("Failed to load drafts", err);
    }
  };

  const handleFieldChange = (key: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSave = async () => {
    if (!templateId) return;
    setSaving(true);
    try {
      const newDraft = await createDraft({
        templateId,
        formData,
        drawingDataUrl: drawingDataUrl || undefined
      });
      setDraftId(newDraft.id);
      setLastSaved(new Date().toLocaleTimeString());
      setShowDownload(false);
    } catch (err) {
      console.error("Failed to save", err);
      alert("Failed to save draft");
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    if (!draftId) {
      // Prompt save if dirty? For now just alert.
      alert("Please save your draft first.");
      return;
    }

    setExporting(true);
    try {
      await exportDraft(draftId);
      setShowDownload(true);
    } catch (err) {
      console.error("Failed to export", err);
      alert("Failed to export PDF");
    } finally {
      setExporting(false);
    }
  };

  const downloadUrl = draftId ? `/api/drafts/${draftId}/export/file` : "#";

  if (!templateId) {
    return (
      <div style={{ padding: "2rem" }}>
        <h1>Editor</h1>
        <p>Missing templateId in URL.</p>
        <Link to="/templates">Back</Link>
      </div>
    );
  }

  const pdfUrl = getTemplateFileUrl(templateId);

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      <header style={{
        padding: "1rem",
        borderBottom: "1px solid #ccc",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexShrink: 0
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <Link to="/templates" style={{ textDecoration: "none", fontWeight: "bold" }}>← Back</Link>
          <span style={{ color: "#ccc" }}>|</span>
          <h2 style={{ margin: 0 }}>Editor</h2>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          {lastSaved && <span style={{ color: "green", fontSize: "0.9rem" }}>Saved at {lastSaved}</span>}

          <button
            onClick={handleSave}
            disabled={saving || exporting}
            style={{
              padding: "0.5rem 1rem",
              backgroundColor: "#28a745",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: (saving || exporting) ? "wait" : "pointer"
            }}
          >
            {saving ? "Saving..." : "Save Draft"}
          </button>

          {showDownload ? (
            <a
              href={downloadUrl}
              target="_blank"
              rel="noreferrer"
              style={{
                padding: "0.5rem 1rem",
                backgroundColor: "#17a2b8",
                color: "white",
                textDecoration: "none",
                borderRadius: "4px"
              }}
            >
              Download PDF
            </a>
          ) : (
            <button
              onClick={handleExport}
              disabled={saving || exporting || !draftId}
              style={{
                padding: "0.5rem 1rem",
                backgroundColor: "#007bff",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: (saving || exporting) ? "wait" : "pointer",
                opacity: !draftId ? 0.6 : 1
              }}
            >
              {exporting ? "Exporting..." : "Export PDF"}
            </button>
          )}
        </div>
      </header>

      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* PDF Viewer (Center - with Overlay) */}
        <div style={{ flex: 1, backgroundColor: "#555", position: "relative" }}>
          <PdfViewer
            fileUrl={pdfUrl}
            fields={fields}
            formData={formData}
            onChange={handleFieldChange}
          />
        </div>

        {/* Sidebar (Right) - Optional, kept for Drawing and debug */}
        <div style={{ width: "300px", overflowY: "auto", backgroundColor: "#f9f9f9", borderLeft: "1px solid #ccc", display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ padding: "1rem" }}>
            <h4>Signature / Drawing</h4>
            <CanvasLayer onDataUrlChange={setDrawingDataUrl} />
          </div>

          <div style={{ padding: "1rem", borderTop: "1px solid #eee" }}>
            <details>
              <summary>Raw Form Data (Debug)</summary>
              <pre style={{ fontSize: "10px", whiteSpace: "pre-wrap" }}>
                {JSON.stringify(formData, null, 2)}
              </pre>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}
