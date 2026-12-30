"use client";

import Image from "next/image";
import { useState } from "react";

export type UploadedResumeFile = {
  filename: string;
  size: number;
  kind: "pdf" | "txt" | "md";
  pages: number;
  previewDataUrl: string | null;
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    const kb = bytes / 1024;
    return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function kindLabel(kind: UploadedResumeFile["kind"]): string {
  if (kind === "pdf") return "PDF";
  if (kind === "md") return "MD";
  return "TXT";
}

export function UploadedResumeCard({
  file,
  wordCount,
  onReplace,
  onRemove,
}: {
  file: UploadedResumeFile;
  wordCount: number;
  onReplace: () => void;
  onRemove: () => void;
}) {
  const [previewFailed, setPreviewFailed] = useState(false);
  const showPdfPreview = file.kind === "pdf" && Boolean(file.previewDataUrl) && !previewFailed;
  const pageLabel = file.kind === "pdf" ? `${file.pages} ${file.pages === 1 ? "page" : "pages"}` : null;

  return (
    <div className="rf-file-card">
      <div className="rf-file-preview" aria-hidden={showPdfPreview ? undefined : true}>
        {showPdfPreview ? (
          <Image
            src={file.previewDataUrl ?? ""}
            alt={`Preview of page 1 of ${file.filename}`}
            width={108}
            height={140}
            unoptimized
            onError={() => setPreviewFailed(true)}
          />
        ) : (
          <div className={`rf-file-fallback rf-file-fallback-${file.kind}`}>
            <span className="rf-file-fallback-kind">{kindLabel(file.kind)}</span>
            <span className="rf-file-fallback-lines" />
            <span className="rf-file-fallback-lines is-short" />
            <span className="rf-file-fallback-lines" />
          </div>
        )}
      </div>
      <div className="rf-file-meta">
        <p className="rf-file-name">{file.filename}</p>
        <p className="rf-file-stats">
          {formatFileSize(file.size)}
          {pageLabel ? ` · ${pageLabel}` : ""}
          {` · ${wordCount} words`}
        </p>
        <p className="rf-file-ready">Ready to analyze</p>
        <div className="rf-file-actions">
          <button type="button" className="rf-btn-ghost rf-btn-small" onClick={onReplace}>
            Replace file
          </button>
          <button type="button" className="rf-btn-ghost rf-btn-small" onClick={onRemove}>
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}
