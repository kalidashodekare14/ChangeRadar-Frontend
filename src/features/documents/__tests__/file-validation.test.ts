import { describe, expect, it } from "vitest";
import { getUploadMimeType, isSupportedUploadFile, MAX_UPLOAD_BYTES } from "../types";

function makeFile(name: string, size: number, type = ""): File {
  const file = new File(["a".repeat(Math.min(size, 10))], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("document upload validation", () => {
  it("accepts supported extensions", () => {
    expect(isSupportedUploadFile(makeFile("a.pdf", 100, "application/pdf")).ok).toBe(true);
    expect(isSupportedUploadFile(makeFile("a.docx", 100, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")).ok).toBe(true);
    expect(isSupportedUploadFile(makeFile("a.txt", 100, "text/plain")).ok).toBe(true);
    expect(isSupportedUploadFile(makeFile("a.md", 100, "text/markdown")).ok).toBe(true);
  });

  it("rejects unsupported extension", () => {
    const res = isSupportedUploadFile(makeFile("a.exe", 100, "application/octet-stream"));
    expect(res.ok).toBe(false);
  });

  it("rejects oversized files", () => {
    const res = isSupportedUploadFile(makeFile("a.pdf", MAX_UPLOAD_BYTES + 1, "application/pdf"));
    expect(res.ok).toBe(false);
  });

  it("infers mime type from extension when missing", () => {
    expect(getUploadMimeType(makeFile("a.md", 10, ""))).toBe("text/markdown");
    expect(getUploadMimeType(makeFile("a.pdf", 10, ""))).toBe("application/pdf");
  });
});
