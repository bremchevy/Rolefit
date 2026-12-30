import { getHistoryItem } from "@/lib/history";
import { UUID_RE } from "@/lib/limits";
import { readSessionId } from "@/lib/session";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const sessionId = readSessionId(request);
  if (!sessionId) {
    return Response.json({ error: "Missing or invalid session." }, { status: 400 });
  }
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return Response.json({ error: "Invalid analysis id." }, { status: 400 });
  }
  try {
    const item = await getHistoryItem(sessionId, id);
    if (!item) return Response.json({ error: "Analysis not found." }, { status: 404 });
    return Response.json({ item });
  } catch {
    return Response.json({ error: "History is unavailable right now." }, { status: 503 });
  }
}
