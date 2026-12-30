import { extractText, renderPageAsImage } from "unpdf";
import { MAX_PDF_PAGES, MAX_RESUME_CHARS, MAX_UPLOAD_BYTES } from "@/lib/limits";
import { clientKey, rateLimit } from "@/lib/session";

const TEXT_TYPES = new Set(["text/plain", "text/markdown", "text/x-markdown"]);

function extensionOf(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx === -1 ? "" : name.slice(idx + 1).toLowerCase();
}

async function previewPdfPage(bytes: Uint8Array): Promise<string | null> {
  try {
    return await renderPageAsImage(bytes.slice(), 1, {
      canvasImport: () => import("@napi-rs/canvas"),
      width: 360,
      format: "jpeg",
      quality: 0.82,
      toDataURL: true,
    });
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  if (!rateLimit(`parse:${clientKey(request)}`, 40, 10 * 60 * 1000)) {
    return Response.json({ error: "Too many uploads. Wait a few minutes and try again." }, { status: 429 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Upload a .pdf, .txt, or .md file." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "Missing file field." }, { status: 400 });
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return Response.json({ error: "File must be between 1 byte and 4 MB." }, { status: 413 });
  }

  const ext = extensionOf(file.name);
  const bytes = new Uint8Array(await file.arrayBuffer());

  try {
    if (ext === "pdf" || file.type === "application/pdf") {
      if (bytes.length < 5 || String.fromCharCode(...bytes.slice(0, 4)) !== "%PDF") {
        return Response.json({ error: "That file is not a valid PDF." }, { status: 400 });
      }
      const extracted = await extractText(bytes.slice(), { mergePages: true });
      if (extracted.totalPages > MAX_PDF_PAGES) {
        return Response.json({ error: `PDF is longer than ${MAX_PDF_PAGES} pages.` }, { status: 413 });
      }
      const text = extracted.text.replace(/\u0000/g, "").trim();
      if (text.length < 40) {
        return Response.json(
          { error: "Could not extract enough text from that PDF. Try a text-based resume, not a scan." },
          { status: 422 },
        );
      }
      return Response.json({
        text: text.slice(0, MAX_RESUME_CHARS),
        filename: file.name,
        size: file.size,
        pages: extracted.totalPages,
        kind: "pdf",
        previewDataUrl: await previewPdfPage(bytes),
      });
    }

    if (ext === "txt" || ext === "md" || ((ext === "" || ext === "txt" || ext === "md") && TEXT_TYPES.has(file.type))) {
      const text = new TextDecoder("utf-8", { fatal: false }).decode(bytes).replace(/\u0000/g, "").trim();
      if (text.length < 40) {
        return Response.json({ error: "That file does not contain enough resume text." }, { status: 422 });
      }
      return Response.json({
        text: text.slice(0, MAX_RESUME_CHARS),
        filename: file.name,
        size: file.size,
        pages: 1,
        kind: ext === "md" ? "md" : "txt",
        previewDataUrl: null,
      });
    }

    return Response.json({ error: "Upload a .pdf, .txt, or .md resume." }, { status: 415 });
  } catch {
    return Response.json({ error: "Could not parse that file." }, { status: 422 });
  }
}
