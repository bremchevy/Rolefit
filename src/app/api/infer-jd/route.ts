import { inferJobDescription } from "@/lib/infer-jd";
import { MAX_RESUME_CHARS, MIN_RESUME_CHARS } from "@/lib/limits";
import { clientKey, rateLimit } from "@/lib/session";

export async function POST(request: Request) {
  if (!rateLimit(`infer:${clientKey(request)}`, 40, 10 * 60 * 1000)) {
    return Response.json({ error: "Too many requests. Wait a few minutes and try again." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send JSON with a resume field." }, { status: 400 });
  }

  const resume =
    body && typeof body === "object" && typeof (body as { resume?: unknown }).resume === "string"
      ? (body as { resume: string }).resume.trim()
      : "";

  if (resume.length < MIN_RESUME_CHARS) {
    return Response.json(
      { error: "Paste or upload a fuller resume before inferring a job description." },
      { status: 400 },
    );
  }
  if (resume.length > MAX_RESUME_CHARS) {
    return Response.json({ error: "Resume is too long." }, { status: 413 });
  }

  const inferred = inferJobDescription(resume);
  return Response.json(inferred);
}
