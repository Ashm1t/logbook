namespace Backend.Core.DTOs;

public record PdfFieldDto(
    string Name,
    int PageNumber,
    float X,
    float Y,
    float Width,
    float Height
);
