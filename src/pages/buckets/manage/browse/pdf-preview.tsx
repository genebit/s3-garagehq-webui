import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import type { PDFDocumentLoadingTask, RenderTask } from "pdfjs-dist";

/** Pages rendered in the pane; longer documents point to "Open in new tab". */
export const PDF_PREVIEW_MAX_PAGES = 20;

type Props = {
  url: string;
  name: string;
  onError: () => void;
};

// pdf.js and its worker are large, so they load only when a PDF is previewed.
const loadPdfJs = async () => {
  const [pdfjs, worker] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjs;
};

/**
 * Renders a PDF's pages as plain canvases. Unlike an <iframe>, this shows the
 * document without the browser's built-in viewer toolbar (Firefox's pdf.js
 * viewer ignores the `#toolbar=0` hint).
 */
const PdfPreview = ({ url, name, onError }: Props) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let loadingTask: PDFDocumentLoadingTask | null = null;
    let renderTask: RenderTask | null = null;
    setPageCount(null);
    container.replaceChildren();

    (async () => {
      const pdfjs = await loadPdfJs();
      if (cancelled) return;

      loadingTask = pdfjs.getDocument({ url, withCredentials: true });
      const doc = await loadingTask.promise;
      if (cancelled) return;
      setPageCount(doc.numPages);

      const width = container.clientWidth || 300;
      const ratio = window.devicePixelRatio || 1;
      const pages = Math.min(doc.numPages, PDF_PREVIEW_MAX_PAGES);

      for (let n = 1; n <= pages && !cancelled; n++) {
        const page = await doc.getPage(n);
        if (cancelled) return;

        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: (width / base.width) * ratio });
        const canvas = document.createElement("canvas");
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = "100%";
        canvas.className = "block bg-white shadow-sm";
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", `Page ${n} of ${doc.numPages}`);
        container.appendChild(canvas);

        renderTask = page.render({ canvas, viewport });
        await renderTask.promise;
      }
    })().catch((err) => {
      if (cancelled || err?.name === "RenderingCancelledException") return;
      console.error("Cannot preview PDF:", err);
      onErrorRef.current();
    });

    return () => {
      cancelled = true;
      renderTask?.cancel();
      loadingTask?.destroy();
    };
  }, [url]);

  return (
    <div
      role="document"
      aria-label={name}
      className="relative h-full w-full overflow-y-auto rounded border bg-muted"
    >
      {pageCount === null ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <Loader2 size={24} className="animate-spin text-muted-foreground" />
        </div>
      ) : null}
      <div ref={containerRef} className="flex flex-col gap-2 p-2" />
      {pageCount !== null && pageCount > PDF_PREVIEW_MAX_PAGES ? (
        <p className="px-2 pb-2 text-center text-xs text-muted-foreground">
          Showing the first {PDF_PREVIEW_MAX_PAGES} of {pageCount} pages. Open the
          file in a new tab to see the rest.
        </p>
      ) : null}
    </div>
  );
};

export default PdfPreview;
