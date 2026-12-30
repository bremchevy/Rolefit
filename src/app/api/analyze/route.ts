import { evaluateResume, reportFingerprint } from "@/lib/evaluate";
import { saveAnalysis } from "@/lib/history";
import { inferJobDescription } from "@/lib/infer-jd";
import {
  MAX_JD_CHARS,
  MAX_RESUME_CHARS,
  MIN_JD_CHARS,
  MIN_RESUME_CHARS,
} from "@/lib/limits";
import { clientKey, rateLimit, readSessionId } from "@/lib/session";

export async function POST(request: Request) {
  if (!rateLimit(`analyze:${clientKey(request)}`, 30, 10 * 60 * 1000)) {
    return Response.json({ error: "Too many evaluations. Wait a few minutes and try again." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send JSON with resume and jobDescription." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const resume = typeof (body as { resume?: unknown }).resume === "string"
    ? (body as { resume: string }).resume.trim()
    : "";
  let jobDescription = typeof (body as { jobDescription?: unknown }).jobDescription === "string"
    ? (body as { jobDescription: string }).jobDescription.trim()
    : "";
  const presetId =
    typeof (body as { presetId?: unknown }).presetId === "string"
      ? (body as { presetId: string }).presetId.slice(0, 64)
      : null;

  if (resume.length < MIN_RESUME_CHARS) {
    return Response.json(
      { error: "Paste or upload a fuller resume (at least a short paragraph)." },
      { status: 400 },
    );
  }

  let inferred = false;
  if (jobDescription.length < MIN_JD_CHARS) {
    jobDescription = inferJobDescription(resume).jobDescription;
    inferred = true;
  }

  if (resume.length > MAX_RESUME_CHARS || jobDescription.length > MAX_JD_CHARS) {
    return Response.json({ error: "Resume or job description is too long." }, { status: 413 });
  }

  const report = evaluateResume(resume, jobDescription);
  const sessionId = readSessionId(request);
  const hashes = reportFingerprint(resume, jobDescription);

  if (sessionId) {
    try {
      await saveAnalysis({
        sessionId,
        presetId,
        resume,
        jobDescription,
        resumeHash: hashes.resumeHash,
        jdHash: hashes.jdHash,
        report,
      });
    } catch {
      // Evaluation still succeeds if history storage is unavailable.
    }
  }

  return Response.json({
    report,
    resumeHash: hashes.resumeHash,
    jdHash: hashes.jdHash,
    jobDescription,
    inferred,
  });
}
