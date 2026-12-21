// Lightweight local-first health endpoint: no database, no .env required.
export const dynamic = "force-static";

export function GET() {
  return Response.json({ ok: true, mode: "localStorage" });
}
