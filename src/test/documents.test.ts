import { describe, expect, it } from "vitest";
import { MAX_DOCUMENT_BYTES, documentMimeType, documentValidationError } from "@/lib/documents";

describe("button documents", () => {
  it("accepts PDF, Word and plain text documents", () => {
    for (const file of [
      { name: "vodic.pdf", type: "application/pdf" },
      { name: "vodic.doc", type: "application/msword" },
      { name: "vodic.docx", type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
      { name: "vodic.txt", type: "text/plain" },
    ]) {
      expect(documentValidationError({ ...file, size: 1024 })).toBeNull();
    }
  });

  it("recognises a document extension when the browser supplies no MIME type", () => {
    expect(documentMimeType({ name: "VODIC.PDF", type: "" })).toBe("application/pdf");
  });

  it("rejects unsupported and empty files", () => {
    expect(documentValidationError({ name: "stranica.html", type: "text/html", size: 100 })).toMatch("PDF");
    expect(documentValidationError({ name: "vodic.pdf", type: "application/pdf", size: 0 })).toMatch("prazan");
  });

  it("rejects documents over 10 MB", () => {
    expect(documentValidationError({ name: "vodic.pdf", type: "application/pdf", size: MAX_DOCUMENT_BYTES + 1 })).toMatch("10 MB");
  });
});
