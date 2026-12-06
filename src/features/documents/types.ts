export type DocumentStatus = "ACTIVE" | "ARCHIVED" | "DELETED" | (string & {});

export type VersionProcessingStatus =
  | "PENDING"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED"
  | (string & {});

export type DocumentLatestVersionDto = {
  id: string;
  versionNumber: number;
  processingStatus: VersionProcessingStatus;
};

export type DocumentDto = {
  id: string;
  title: string;
  description: string | null;
  status: DocumentStatus;
  createdBy: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
  latestVersion: DocumentLatestVersionDto | null;
};

export type VersionDto = {
  id: string;
  versionNumber: number;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  processingStatus: VersionProcessingStatus;
  errorCode: string | null;
  uploadedBy: { id: string; name: string };
  createdAt: string;
};

export type VersionContentBlockDto = {
  id: string;
  type: string;
  level: number | null;
  text: string;
  sectionPath: string[] | null;
  page: number | null;
};

export type VersionContentDto = {
  blocks: VersionContentBlockDto[];
};

export type UploadUrlRequest = {
  filename: string;
  mimeType: string;
  size: number;
};

export type UploadUrlResponse = {
  uploadUrl: string;
  uploadToken: string;
};

export type CompleteUploadRequest = {
  uploadToken: string;
};

export type DownloadUrlResponse = {
  downloadUrl: string;
};

export type DocumentsSort = "createdAt" | "updatedAt" | "title";
export type SortOrder = "asc" | "desc";
export type DocumentStatusFilter = "ACTIVE" | "ARCHIVED";

export type GetDocumentsParams = {
  workspaceId: string;
  page?: number;
  pageSize?: number;
  search?: string;
  status?: DocumentStatusFilter;
  sort?: DocumentsSort;
  order?: SortOrder;
};

export type CreateDocumentPayload = {
  title: string;
  description?: string;
};

export type UpdateDocumentPayload = {
  title?: string;
  description?: string | null;
};

export type PaginatedDocuments = {
  items: DocumentDto[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
};

export const DOCUMENT_ACCEPT_EXTENSIONS = [".pdf", ".docx", ".txt", ".md"] as const;
export const DOCUMENT_ACCEPT_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "text/markdown",
  "text/x-markdown",
] as const;
// Architecture states <= 10 MB; keep single-sourced for client validation.
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isSupportedUploadFile(file: File): { ok: true } | { ok: false; reason: string } {
  const name = file.name.toLowerCase();
  const ext = DOCUMENT_ACCEPT_EXTENSIONS.find((e) => name.endsWith(e));
  if (!ext) {
    return { ok: false, reason: "Unsupported file type. Use PDF, DOCX, TXT, or Markdown." };
  }
  if (file.size < 1) {
    return { ok: false, reason: "File is empty." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, reason: `File is too large. Maximum size is ${formatBytes(MAX_UPLOAD_BYTES)}.` };
  }
  // Some browsers report empty/generic mime for .md; allow by extension when mime is missing/generic.
  const mime = (file.type || "").toLowerCase();
  if (mime) {
    const allowedMime =
      (DOCUMENT_ACCEPT_MIME_TYPES as readonly string[]).includes(mime) ||
      mime === "application/octet-stream" ||
      mime === "";
    // Extension is authoritative for our supported set; accept common browser mimes.
    if (!allowedMime && ext !== ".md" && ext !== ".txt") {
      // For pdf/docx we expect a known mime, but don't block if extension matched and mime is odd.
      // Keep this lenient to avoid false negatives across browsers.
    }
  }
  return { ok: true };
}

export function getUploadMimeType(file: File): string {
  if (file.type) return file.type;
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return "application/pdf";
  if (name.endsWith(".docx"))
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (name.endsWith(".md")) return "text/markdown";
  if (name.endsWith(".txt")) return "text/plain";
  return "application/octet-stream";
}
