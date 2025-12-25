using System.Text.Json;
using iText.Forms;
using iText.Forms.Fields;
using iText.Kernel.Pdf;
using iText.Kernel.Pdf.Canvas;
using iText.Kernel.Pdf.Xobject;
using iText.Layout;
using iText.Layout.Element;

namespace Backend.Pdf;

public interface IPdfExporter
{
    Task<string> ExportDraftAsync(string templatePath, string draftId, string userId, JsonDocument formData, string? drawingPath, string contentRootPath);
    List<Backend.Core.DTOs.PdfFieldDto> GetFormFields(string templatePath);
}

public class PdfExporter : IPdfExporter
{
    public List<Backend.Core.DTOs.PdfFieldDto> GetFormFields(string templatePath)
    {
        if (!File.Exists(templatePath)) return new List<Backend.Core.DTOs.PdfFieldDto>();

        try 
        {
            using var reader = new PdfReader(templatePath);
            using var pdfDoc = new PdfDocument(reader);
            var form = PdfAcroForm.GetAcroForm(pdfDoc, false);
            if (form == null) return new List<Backend.Core.DTOs.PdfFieldDto>();

            var fields = form.GetFormFields(); // Use GetFormFields() or GetAllFormFields() as per iText 7.2.5
            var result = new List<Backend.Core.DTOs.PdfFieldDto>();

            foreach (var kvp in fields)
            {
                var name = kvp.Key;
                var field = kvp.Value;
                var widgets = field.GetWidgets();
                
                if (widgets != null && widgets.Count > 0)
                {
                    // A field can have multiple widgets (e.g. checkbox group), we take the first one or all?
                    // For typical text fields, usually 1 widget.
                    // Let's create a DTO for each widget to be safe, or just the first.
                    // Interactive form usually needs all if they are split.
                    
                    foreach(var widget in widgets)
                    {
                        var page = widget.GetPage();
                        var pageNum = pdfDoc.GetPageNumber(page);
                        var rectArray = widget.GetRectangle();
                        var rect = rectArray.ToRectangle(); 
                        
                        // PdfFieldDto(Name, PageNumber, X, Y, Width, Height)
                        
                        var pageHeight = page.GetPageSize().GetHeight();
                        
                        var x = rect.GetX();
                        var width = rect.GetWidth();
                        var height = rect.GetHeight();
                        var htmlTop = pageHeight - rect.GetTop(); // Distance from top edge
                        
                        result.Add(new Backend.Core.DTOs.PdfFieldDto(name, pageNum, x, htmlTop, width, height));
                    }
                }
            }
            return result;
        }
        catch (Exception ex)
        {
            // Log?
            return new List<Backend.Core.DTOs.PdfFieldDto>();
        }
    }

    public async Task<string> ExportDraftAsync(string templatePath, string draftId, string userId, JsonDocument formData, string? drawingPath, string contentRootPath)
    {
        return await Task.Run(() => ExportDraftSync(templatePath, draftId, userId, formData, drawingPath, contentRootPath));
    }

    private string ExportDraftSync(string templatePath, string draftId, string userId, JsonDocument formData, string? drawingPath, string contentRootPath)
    {
        // Create output directory
        var exportsDir = Path.GetFullPath(Path.Combine(contentRootPath, "..", "..", "storage", "exports", userId));
        Directory.CreateDirectory(exportsDir);
        var outputPath = Path.Combine(exportsDir, $"{draftId}.pdf");

        if (!File.Exists(templatePath))
            throw new FileNotFoundException($"Template file not found: {templatePath}");

        // Use iText to process the PDF
        // We write to a memory stream first or directly to file. 
        // For file locking safety, let's write to a temp file then move, or just write directly inside Retry.
        // iText writing to a file stream might keep it open if we crash.
        // Let's write to a MemoryStream then write bytes to file.

        using var memoryStream = new MemoryStream();
        
        try 
        {
            using var reader = new PdfReader(templatePath);
            using var writer = new PdfWriter(memoryStream);
            using var pdfDoc = new PdfDocument(reader, writer);
            using var document = new Document(pdfDoc);

            // 1. Fill Form Fields (AcroForm)
            var form = PdfAcroForm.GetAcroForm(pdfDoc, true);
            if (form != null)
            {
                FillFormFields(form.GetFormFields(), formData, contentRootPath);
                form.FlattenFields(); // Flatten so they are permanent
            }

            // 2. Add Drawing Overlay (if exists)
            if (!string.IsNullOrEmpty(drawingPath) && File.Exists(drawingPath))
            {
                 AddDrawingOverlay(document, pdfDoc, drawingPath);
            }
            
            // 3. Add Key-Value Overlay (for non-AcroForm fallback, or summary)
            // The user wants "entries overlaid on the fields in scanned pdf". 
            // Since we don't have detection yet, let's at least ensure data is visible.
            // But usually we don't want to spam the document. 
            // Let's skip AddFormDataOverlay for now unless requested, or maybe append a page?
            // The existing code had AddFormDataOverlay method. Let's NOT call it by default as it might obscure content.
            // If the user filled AcroFields, they are filled.
            // If it's a scanned PDF, they want "overlay on the fields". We don't know coordinates yet.
            // So for now, ONLY AcroForm filling and signature is safe.
            
            document.Close(); // Closes pdfDoc, writer, reader
        }
        catch (Exception ex)
        {
            try 
            {
               var logDir = Path.GetFullPath(Path.Combine(contentRootPath, "..", "..", "storage", "logs"));
               Directory.CreateDirectory(logDir);
               File.AppendAllText(Path.Combine(logDir, "export_error.log"), $"{DateTime.Now}: {ex.Message}\n{ex.StackTrace}\n\n");
            }
            catch {}
            throw new Exception($"Failed to generate PDF: {ex.Message}", ex);
        }

        var pdfBytes = memoryStream.ToArray();

        // Atomically write the PDF bytes to the final output file using retry logic
        RetryFileOperation(() =>
        {
            if (File.Exists(outputPath)) File.Delete(outputPath);
            File.WriteAllBytes(outputPath, pdfBytes);
        });

        return outputPath;
    }

    /// <summary>
    /// Retries a file operation (Delete, Move) up to 5 times with 100ms delay
    /// if IOException or UnauthorizedAccessException occurs (Windows file lock scenarios).
    /// </summary>
    private void RetryFileOperation(Action operation)
    {
        const int maxRetries = 5;
        const int delayMs = 100;

        for (int attempt = 0; attempt < maxRetries; attempt++)
        {
            try
            {
                operation();
                return;
            }
            catch (IOException) when (attempt < maxRetries - 1)
            {
                System.Threading.Thread.Sleep(delayMs);
            }
            catch (UnauthorizedAccessException) when (attempt < maxRetries - 1)
            {
                System.Threading.Thread.Sleep(delayMs);
            }
        }

        // Final attempt without catch; let exception propagate if all retries exhausted
        operation();
    }

    private void FillFormFields(IDictionary<string, PdfFormField> fields, JsonDocument formData, string contentRootPath)
    {
        var logPath = Path.Combine(contentRootPath, "..", "..", "storage", "logs", "export_debug.log");
        var log = new List<string>();
        log.Add($"--- Start FillFormFields {DateTime.Now} ---");
        
        try
        {
            var root = formData.RootElement;
            log.Add($"Incoming Form Data Keys: {string.Join(", ", root.EnumerateObject().Select(p => p.Name))}");
            log.Add($"PDF Fields Found: {string.Join(", ", fields.Keys)}");

            foreach (var kvp in fields)
            {
                var fieldName = kvp.Key;
                var field = kvp.Value;

                if (root.TryGetProperty(fieldName, out var value))
                {
                    log.Add($"Matched Field: '{fieldName}'");
                    try
                    {
                        string strValue = value.ValueKind switch
                        {
                            System.Text.Json.JsonValueKind.True => "Yes",
                            System.Text.Json.JsonValueKind.False => "Off",
                            System.Text.Json.JsonValueKind.String => value.GetString() ?? "",
                            System.Text.Json.JsonValueKind.Number => value.GetRawText(),
                            _ => value.GetRawText()
                        };

                        log.Add($"Setting Value: '{strValue}'");
                        field.SetValue(strValue);
                    }
                    catch (Exception valEx)
                    {
                        log.Add($"Error setting value for '{fieldName}': {valEx.Message}");
                    }
                }
                else
                {
                    log.Add($"No data for field: '{fieldName}'");
                }
            }
        }
        catch (Exception ex)
        {
             log.Add($"Critical Error in FillFormFields: {ex.Message}");
        }
        finally
        {
            log.Add("--- End FillFormFields ---");
            try { File.AppendAllLines(logPath, log); } catch {}
        }
    }

    private void AddFormDataOverlay(Document document, JsonDocument formData)
    {
        try
        {
            // Create a small text box; layout engine will place it on page 1 by default
            var paragraph = new Paragraph()
                .SetFontSize(8)
                .SetMarginLeft(10)
                .SetMarginTop(10);

            paragraph.Add("Form Data:\n");

            var root = formData.RootElement;
            foreach (var property in root.EnumerateObject())
            {
                var val = property.Value.ValueKind switch
                {
                    System.Text.Json.JsonValueKind.String => property.Value.GetString() ?? "(null)",
                    System.Text.Json.JsonValueKind.True => "true",
                    System.Text.Json.JsonValueKind.False => "false",
                    System.Text.Json.JsonValueKind.Number => property.Value.GetRawText(),
                    _ => property.Value.GetRawText()
                };

                paragraph.Add($"{property.Name}: {val}\n");
            }

            document.Add(paragraph);
        }
        catch
        {
            // Silently fail if overlay can't be added
        }
    }

    private void AddDrawingOverlay(Document document, PdfDocument pdfDoc, string drawingPath)
    {
        // Overlay drawing PNG on page 1 at a reasonable position
        try
        {
            var imageBytes = File.ReadAllBytes(drawingPath);
            var imageData = iText.IO.Image.ImageDataFactory.Create(imageBytes);
            var image = new Image(imageData);

            // Scale image reasonably (e.g., 150x150 px) and position at top-right
            image.SetWidth(150);
            image.SetHeight(150);
            var firstPage = pdfDoc.GetFirstPage();
            image.SetFixedPosition(1, firstPage.GetMediaBox().GetWidth() - 160, firstPage.GetMediaBox().GetHeight() - 160);
            document.Add(image);
        }
        catch
        {
            // Silently fail if drawing can't be added
        }
    }
}


