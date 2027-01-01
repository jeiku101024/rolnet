"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { FormPanel } from "@/components/ui/form-panel";
import { FormStatusMessage, SubmitButton } from "@/components/forms/form-status";
import { clientErrorMessage, useActionForm, type FormOutcome } from "@/components/forms/use-action-form";
import { useDownloadOverlayWide } from "@/components/reports/download-report-button";
import { ReportPreview } from "@/components/reports/report-preview";
import type { PreviewLoadResult, ReportPreview as ReportPreviewData } from "@/lib/reports/sheet-preview";

/**
 * Feature 019 (contracts/download-overlay.md) and feature 029 (contracts/preview-ui.md): the card inside a download
 * overlay. It shows the fields it is given, a "Download .xlsx" button with a pending label, the result or error
 * message, and a Retry button after an error. `onDownload` does the work and reports the outcome; selections are kept
 * either way. With `loadPreview` it also offers "Preview": the choices are hidden (not unmounted, so every selection
 * stays) while the report's contents show, with Back and Download .xlsx underneath.
 */
export function DownloadCard({ children, onDownload, loadPreview }: { children: ReactNode; onDownload: () => Promise<FormOutcome>; loadPreview?: () => Promise<PreviewLoadResult> }) {
  const formRef = useRef<HTMLFormElement>(null);
  const busy = useRef(false);
  const retryPreview = useRef(false);
  const { pending, status, submit } = useActionForm();
  const setWide = useDownloadOverlayWide();
  const [preview, setPreview] = useState<ReportPreviewData | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const showingPreview = preview !== null;

  useEffect(() => {
    setWide(showingPreview);
    return () => setWide(false);
  }, [showingPreview, setWide]);

  async function showPreview() {
    if (!loadPreview || busy.current) return;
    busy.current = true;
    retryPreview.current = true;
    setPreviewing(true);
    setPreviewError(null);
    try {
      const result = await loadPreview();
      if (result.ok) setPreview(result.preview);
      else setPreviewError(result.message);
    } catch (error) {
      setPreviewError(clientErrorMessage(error));
    } finally {
      busy.current = false;
      setPreviewing(false);
    }
  }

  const disabled = pending || previewing;
  const downloadFailed = status?.kind === "error" && !pending;
  const previewFailed = previewError !== null && !previewing;

  return <FormPanel ref={formRef} className="space-y-5" onSubmit={(event) => { retryPreview.current = false; return submit(onDownload)(event); }}>
    <div hidden={showingPreview} className="space-y-5">{children}</div>
    {preview ? <ReportPreview preview={preview} /> : null}
    <div className="flex flex-wrap items-center gap-3">
      {preview ? <Button type="button" variant="outline" disabled={disabled} onClick={() => { setPreview(null); setPreviewError(null); }}>Back</Button> : null}
      {!preview && loadPreview ? <Button type="button" variant="outline" disabled={disabled} aria-busy={previewing || undefined} onClick={showPreview}>{previewing ? "Preparing preview…" : "Preview"}</Button> : null}
      <SubmitButton pending={pending} disabled={disabled} pendingLabel="Creating report…">Download .xlsx</SubmitButton>
      <FormStatusMessage status={status} />
    </div>
    {previewFailed ? <p role="alert" className="border border-danger/30 bg-danger-soft p-3 text-body-sm text-danger">{previewError}</p> : null}
    {(downloadFailed || previewFailed) ? <Button type="button" variant="outline" onClick={() => (retryPreview.current && previewFailed ? showPreview() : formRef.current?.requestSubmit())}>Retry</Button> : null}
  </FormPanel>;
}
