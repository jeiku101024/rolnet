"use client";

import { useRef, useState } from "react";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { SavingLabel } from "@/components/forms/form-status";
import { clientErrorMessage } from "@/components/forms/use-action-form";
import { ReportPreview } from "@/components/reports/report-preview";
import { failureMessage } from "@/components/reports/use-download";
import { sheetsToPreview, type ReportPreview as ReportPreviewData } from "@/lib/reports/sheet-preview";
import type { SheetModel } from "@/lib/reports/xlsx";

/**
 * Feature 029 (contracts/preview-ui.md, "Distribution dialog"): a Preview button beside the year-end distribution
 * download. It fetches the same sheet the file is made from and shows it in a second dialog with Close and
 * Download .xlsx, because this download has no choices to go Back to.
 */
export function DistributionPreview({ distributionId }: { distributionId: string }) {
  const [preview, setPreview] = useState<ReportPreviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const url = `/api/sinking-fund/distributions/${distributionId}/xlsx`;

  async function open() {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${url}?view=json`);
      if (!response.ok) { setError(await failureMessage(response, "The preview could not be created. Try again.")); return; }
      const body = await response.json() as { fileName: string; preparedAt: string; sheets: SheetModel[] };
      setPreview({ fileName: body.fileName, preparedAt: body.preparedAt, sheets: sheetsToPreview(body.sheets) });
    } catch (reason) {
      setError(clientErrorMessage(reason));
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  return <>
    <Button type="button" variant="outline" disabled={loading} aria-busy={loading || undefined} onClick={open}>
      {loading ? <SavingLabel label="Preparing preview…" /> : <><Eye aria-hidden="true" size={16} />Preview</>}
    </Button>
    {error ? <p role="alert" className="basis-full border border-danger/30 bg-danger-soft p-3 text-body-sm text-danger">{error} <button type="button" className="font-semibold underline" onClick={open}>Retry</button></p> : null}
    <Dialog open={preview !== null} onOpenChange={(next) => { if (!next) setPreview(null); }}>
      <DialogContent title="Year-end distribution preview" className="max-w-4xl">
        {preview ? <ReportPreview preview={preview} /> : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => setPreview(null)}>Close</Button>
          <a className="touch-target inline-flex items-center rounded-md bg-brand px-4 text-body-sm font-semibold text-surface hover:bg-brand-dark" href={url} download>Download .xlsx</a>
        </div>
      </DialogContent>
    </Dialog>
  </>;
}
