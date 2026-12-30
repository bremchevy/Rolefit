import { clearHistory, listHistory } from "@/lib/history";
import { readSessionId } from "@/lib/session";

export async function GET(request: Request) {
  const sessionId = readSessionId(request);
  if (!sessionId) {
    return Response.json({ error: "Missing or invalid session." }, { status: 400 });
  }
  try {
    const items = await listHistory(sessionId);
    return Response.json({ items });
  } catch {
    return Response.json({ error: "History is unavailable right now." }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  const sessionId = readSessionId(request);
  if (!sessionId) {
    return Response.json({ error: "Missing or invalid session." }, { status: 400 });
  }
  try {
    await clearHistory(sessionId);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Could not clear history." }, { status: 503 });
  }
}
