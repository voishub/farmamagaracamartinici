export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const DOCUMENT_ACCEPT = ".pdf,.doc,.docx,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";

const extensionTypes: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
};

export const DOCUMENT_TYPES = Object.values(extensionTypes);

export function documentMimeType(file: { name: string; type: string }): string | undefined {
  if (DOCUMENT_TYPES.includes(file.type)) return file.type;
  const extension = file.name.toLowerCase().split(".").pop() ?? "";
  return extensionTypes[extension];
}

export function documentValidationError(file: { name: string; type: string; size: number }): string | null {
  if (!documentMimeType(file)) return "Dozvoljeni su PDF, DOC, DOCX i TXT dokumenti.";
  if (file.size <= 0) return "Dokument je prazan.";
  if (file.size > MAX_DOCUMENT_BYTES) return "Dokument može imati najviše 10 MB.";
  return null;
}
