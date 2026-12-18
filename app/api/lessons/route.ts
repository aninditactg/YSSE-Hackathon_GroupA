import { NextResponse } from "next/server";
import { LESSONS, QUIZ } from "../../../lib/data/lessons";

export const runtime = "nodejs";

/** GET /api/lessons?kind=social&signal=S2 — published lessons + quiz (EDU-01). */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const kind = params.get("kind");
  const signal = params.get("signal");

  let lessons = LESSONS;
  if (kind) lessons = lessons.filter((l) => l.kind === kind);
  if (signal) lessons = lessons.filter((l) => l.tags.includes(signal));

  return NextResponse.json(
    { lessons, quiz: QUIZ },
    { headers: { "Cache-Control": "no-store" } },
  );
}
