"use client";

import * as React from "react";
import { usePolling } from "@/hooks/usePolling";
import { getApiErrorMessage, isApiErrorCode } from "@/lib/api/formErrors";
import { isApiError, getProcessingErrorMessage } from "@/lib/api/errors";
import { baseApi } from "@/lib/api/baseApi";
import { API_TAGS } from "@/lib/api/tags";
import { useAppDispatch } from "@/store/hooks";
import {
  useCompleteUploadMutation,
  useLazyGetDocumentVersionQuery,
  useRequestUploadUrlMutation,
} from "../api";
import { getUploadMimeType, isSupportedUploadFile, type VersionDto } from "../types";

export type UploadPhase =
  | "idle"
  | "requesting_url"
  | "uploading"
  | "completing"
  | "processing"
  | "ready"
  | "failed"
  | "canceled";

export type UploadState = {
  phase: UploadPhase;
  progress: number;
  fileName: string | null;
  error: string | null;
  version: VersionDto | null;
};

const initialState: UploadState = {
  phase: "idle",
  progress: 0,
  fileName: null,
  error: null,
  version: null,
};

function friendlyUploadError(error: unknown): string {
  if (isApiErrorCode(error, "DUPLICATE_VERSION")) {
    return "This file is identical to the latest version.";
  }
  if (isApiErrorCode(error, "UNSUPPORTED_FILE_TYPE")) {
    return "Unsupported file type. Use PDF, DOCX, TXT, or Markdown.";
  }
  if (isApiErrorCode(error, "FILE_TOO_LARGE")) {
    return "File is too large for upload.";
  }
  if (isApiErrorCode(error, "FILE_SIGNATURE_MISMATCH")) {
    return "The file content does not match its type. Please check the file and try again.";
  }
  if (isApiErrorCode(error, "INVALID_UPLOAD_TOKEN") || isApiErrorCode(error, "UPLOAD_NOT_FOUND")) {
    return "The upload session expired or was not found. Please try again.";
  }
  if (isApiErrorCode(error, "DOCUMENT_NOT_ACTIVE")) {
    return "This document is not active. Unarchive it before uploading a new version.";
  }
  if (isApiError(error) && error.statusCode === 409) {
    return getApiErrorMessage(error, "This upload conflicts with the current document state.");
  }
  return getApiErrorMessage(error, "Upload failed. Please try again.");
}

function putFileWithProgress(opts: {
  url: string;
  file: File;
  contentType: string;
  signal: AbortSignal;
  onProgress: (percent: number) => void;
}): Promise<void> {
  const { url, file, contentType, signal, onProgress } = opts;
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.withCredentials = false;
    xhr.setRequestHeader("Content-Type", contentType);

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      const percent = Math.min(100, Math.max(0, Math.round((event.loaded / event.total) * 100)));
      onProgress(percent);
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`Storage upload failed (${xhr.status}).`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error while uploading the file."));
    xhr.onabort = () => reject(new DOMException("Upload canceled.", "AbortError"));

    const onAbort = () => {
      try {
        xhr.abort();
      } catch {
        // ignore
      }
    };
    signal.addEventListener("abort", onAbort, { once: true });

    try {
      xhr.send(file);
    } catch (e) {
      signal.removeEventListener("abort", onAbort);
      reject(e);
    }
  });
}

export function useVersionUpload(workspaceId: string, documentId: string) {
  const [state, setState] = React.useState<UploadState>(initialState);
  const [requestUploadUrl] = useRequestUploadUrlMutation();
  const [completeUpload] = useCompleteUploadMutation();
  const [triggerGetVersion] = useLazyGetDocumentVersionQuery();
  const dispatch = useAppDispatch();

  const abortRef = React.useRef<AbortController | null>(null);
  const mountedRef = React.useRef(true);
  const invalidatedTerminalVersionRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  const setSafe = React.useCallback((updater: React.SetStateAction<UploadState>) => {
    if (mountedRef.current) setState(updater);
  }, []);

  const invalidateVersionState = React.useCallback(
    (versionId?: string | null) => {
      if (!versionId || invalidatedTerminalVersionRef.current === versionId) return;
      invalidatedTerminalVersionRef.current = versionId;
      dispatch(
        baseApi.util.invalidateTags([
          { type: API_TAGS.Version, id: versionId },
          { type: API_TAGS.Version, id: `DOCUMENT_${documentId}_LIST` },
          { type: API_TAGS.Version, id: `CONTENT_${versionId}` },
          { type: API_TAGS.Document, id: documentId },
          { type: API_TAGS.Document, id: `WORKSPACE_${workspaceId}_LIST` },
          API_TAGS.Document,
          API_TAGS.Version,
          API_TAGS.Processing,
          API_TAGS.Dashboard,
        ]),
      );
    },
    [dispatch, documentId, workspaceId],
  );

  const pollVersion = React.useCallback(async () => {
    const versionId = state.version?.id;
    if (!versionId) return;
    try {
      const v = await triggerGetVersion({ workspaceId, documentId, versionId }, false).unwrap();
      if (!mountedRef.current) return;
      setState((prev) => {
        if (!prev.version || prev.version.id !== v.id) return prev;
        if (v.processingStatus === "COMPLETED") {
          return { ...prev, phase: "ready", version: v, error: null };
        }
        if (v.processingStatus === "FAILED") {
          return {
            ...prev,
            phase: "failed",
            version: v,
            error: getProcessingErrorMessage(v.errorCode, "This version could not be processed. Please try again."),
          };
        }
        return { ...prev, phase: "processing", version: v };
      });

      if (v.processingStatus === "COMPLETED" || v.processingStatus === "FAILED") {
        invalidateVersionState(v.id);
      }
    } catch {
      // Keep polling on transient fetch errors; next poll will retry.
    }
  }, [state.version?.id, triggerGetVersion, workspaceId, documentId, invalidateVersionState]);

  usePolling({
    refetch: pollVersion,
    status: state.phase === "processing" ? state.version?.processingStatus : undefined,
    enabled: state.phase === "processing" && !!state.version?.id,
    terminalStatuses: ["COMPLETED", "FAILED"],
    intervalMs: 2000,
    backoffIntervalMs: 5000,
    backoffAfterMs: 30000,
  });

  const reset = React.useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    invalidatedTerminalVersionRef.current = null;
    setSafe(initialState);
  }, [setSafe]);

  const cancel = React.useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setSafe((prev) => ({
      ...prev,
      phase: prev.phase === "uploading" || prev.phase === "requesting_url" ? "canceled" : prev.phase,
      error: prev.phase === "uploading" || prev.phase === "requesting_url" ? "Upload canceled." : prev.error,
    }));
  }, [setSafe]);

  const start = React.useCallback(
    async (file: File) => {
      const validation = isSupportedUploadFile(file);
      if (!validation.ok) {
        setSafe({
          phase: "failed",
          progress: 0,
          fileName: file.name,
          error: validation.reason,
          version: null,
        });
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setSafe({
        phase: "requesting_url",
        progress: 0,
        fileName: file.name,
        error: null,
        version: null,
      });

      try {
        invalidatedTerminalVersionRef.current = null;
        const mimeType = getUploadMimeType(file);
        const upload = await requestUploadUrl({
          workspaceId,
          documentId,
          body: { filename: file.name, mimeType, size: file.size },
        }).unwrap();

        if (controller.signal.aborted) return;

        setSafe((prev) => ({ ...prev, phase: "uploading", progress: 0 }));

        await putFileWithProgress({
          url: upload.uploadUrl,
          file,
          contentType: mimeType,
          signal: controller.signal,
          onProgress: (percent) => {
            setSafe((prev) => (prev.phase === "uploading" ? { ...prev, progress: percent } : prev));
          },
        });

        if (controller.signal.aborted) return;

        setSafe((prev) => ({ ...prev, phase: "completing", progress: 100 }));

        const version = await completeUpload({
          workspaceId,
          documentId,
          body: { uploadToken: upload.uploadToken },
        }).unwrap();

        if (controller.signal.aborted) return;

        if (version.processingStatus === "COMPLETED") {
          setSafe({ phase: "ready", progress: 100, fileName: file.name, error: null, version });
          invalidateVersionState(version.id);
        } else if (version.processingStatus === "FAILED") {
          setSafe({
            phase: "failed",
            progress: 100,
            fileName: file.name,
            error: getProcessingErrorMessage(version.errorCode, "This version could not be processed. Please try again."),
            version,
          });
          invalidateVersionState(version.id);
        } else {
          setSafe({ phase: "processing", progress: 100, fileName: file.name, error: null, version });
        }
      } catch (error) {
        if (controller.signal.aborted) {
          setSafe((prev) => ({
            ...prev,
            phase: "canceled",
            error: "Upload canceled.",
          }));
          return;
        }
        setSafe((prev) => ({
          ...prev,
          phase: "failed",
          error: friendlyUploadError(error),
        }));
      }
    },
    [workspaceId, documentId, requestUploadUrl, completeUpload, setSafe, invalidateVersionState],
  );

  return {
    ...state,
    start,
    cancel,
    reset,
    isBusy:
      state.phase === "requesting_url" ||
      state.phase === "uploading" ||
      state.phase === "completing" ||
      state.phase === "processing",
  };
}
