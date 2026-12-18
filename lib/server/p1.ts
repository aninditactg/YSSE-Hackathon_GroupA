import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

/**
 * P1 pilot endpoints (history / reports / admin) are scaffolded as 501 stubs.
 * The pilot owner implements auth + the Mongo collections in SRS §11–§12;
 * see README "Member handover (P1)". Do not accept public reports before
 * the DEP-03 pilot gate passes.
 */
export function p1NotImplemented(feature: string) {
  return NextResponse.json(
    {
      error: {
        code: "P1_NOT_IMPLEMENTED",
        message: `${feature} is planned for the P1 pilot and is not available in the P0 demo.`,
        requestId: randomUUID(),
      },
    },
    { status: 501, headers: { "Cache-Control": "no-store" } },
  );
}
