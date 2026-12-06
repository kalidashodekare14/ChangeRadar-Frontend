"use client";

import * as React from "react";
import { UploadCloud, X, RotateCcw, FileUp } from "lucide-react";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { DOCUMENT_ACCEPT_EXTENSIONS, MAX_UPLOAD_BYTES, formatBytes } from "../types";
import { useVersionUpload } from "../hooks/useVersionUpload";
import { VersionStatusBadge } from "./VersionStatusBadge";

export function DocumentUploadPanel({
  workspaceId,
  documentId,
  disabled,
  disabledReason,
  onVersionReady,
}: {
  workspaceId: string;
  documentId: string;
  disabled?: boolean;
  disabledReason?: string;
  onVersionReady?: () => void;
}) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = React.useState(false);
  const upload = useVersionUpload(workspaceId, documentId);
  const lastReadyIdRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (upload.phase === "ready" && upload.version?.id && lastReadyIdRef.current !== upload.version.id) {
      lastReadyIdRef.current = upload.version.id;
      onVersionReady?.();
    }
  }, [upload.phase, upload.version?.id, onVersionReady]);

  const onFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (!file || disabled) return;
    void upload.start(file);
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (disabled || upload.isBusy) return;
    onFiles(e.dataTransfer.files);
  };

  const phaseLabel: Record<string, string> = {
    idle: "Select a file to upload a new version.",
    requesting_url: "Requesting upload URL...",
    uploading: `Uploading... ${upload.progress}%`,
    completing: "Verifying upload...",
    processing: "Processing version...",
    ready: "Version is ready.",
    failed: "Upload failed.",
    canceled: "Upload canceled.",
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Upload new version</CardTitle>
        <CardDescription>
          Supported: PDF, DOCX, TXT, Markdown. Max size {formatBytes(MAX_UPLOAD_BYTES)}.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {disabledReason ? <p className="text-sm text-muted-foreground">{disabledReason}</p> : null}

        <div
          onDragEnter={(e) => {
            e.preventDefault();
            if (!disabled && !upload.isBusy) setDragActive(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled && !upload.isBusy) setDragActive(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragActive(false);
          }}
          onDrop={onDrop}
          className={[
            "rounded-lg border border-dashed p-6 text-center transition-colors",
            dragActive ? "border-primary bg-accent/30" : "border-border bg-background",
            disabled || upload.isBusy ? "opacity-70" : "",
          ].join(" ")}
        >
          <UploadCloud className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
          <p className="mt-2 text-sm text-foreground">
            Drag and drop a file here, or choose a file to upload.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {DOCUMENT_ACCEPT_EXTENSIONS.join(", ")}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <input
              ref={inputRef}
              type="file"
              className="hidden"
              accept={DOCUMENT_ACCEPT_EXTENSIONS.join(",")}
              onChange={(e) => {
                onFiles(e.target.files);
                e.currentTarget.value = "";
              }}
              disabled={disabled || upload.isBusy}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => inputRef.current?.click()}
              disabled={disabled || upload.isBusy}
            >
              <FileUp className="mr-2 h-4 w-4" aria-hidden="true" />
              Choose file
            </Button>
            {upload.phase === "uploading" || upload.phase === "requesting_url" ? (
              <Button type="button" variant="ghost" onClick={upload.cancel}>
                <X className="mr-2 h-4 w-4" aria-hidden="true" />
                Cancel
              </Button>
            ) : null}
            {(upload.phase === "failed" || upload.phase === "canceled" || upload.phase === "ready") && (
              <Button type="button" variant="ghost" onClick={upload.reset}>
                <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
                {upload.phase === "ready" ? "Upload another" : "Reset"}
              </Button>
            )}
          </div>
        </div>

        {upload.phase !== "idle" ? (
          <div className="rounded-md border border-border bg-card p-3" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-foreground">{upload.fileName ?? "Upload"}</p>
                <p className="text-xs text-muted-foreground">{phaseLabel[upload.phase] ?? upload.phase}</p>
              </div>
              {upload.version ? <VersionStatusBadge status={upload.version.processingStatus} /> : null}
            </div>

            {upload.phase === "uploading" ? (
              <div className="mt-3">
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={upload.progress} aria-label="Upload progress">
                  <div className="h-full bg-primary transition-all" style={{ width: `${upload.progress}%` }} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{upload.progress}%</p>
              </div>
            ) : null}

            {upload.error ? <p className="mt-2 text-sm text-destructive">{upload.error}</p> : null}

            {upload.phase === "processing" ? (
              <p className="mt-2 text-xs text-muted-foreground">
                The version is being processed. This page will update automatically.
              </p>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
