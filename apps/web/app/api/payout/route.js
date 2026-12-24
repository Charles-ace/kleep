import { NextResponse } from "next/server";
import { assignPayoutKey } from "@/lib/chain.js";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Hands one visitor the throwaway owner key of one ripe XLM demo policy.
// The key is derived server-side (DEMO_KEY_MASTER + policy id) and belongs to
// a funded testnet-only account that holds no real value. It is never the
// admin, underwriter, keeper or KUSD issuer key. No caching.
export async function POST(request) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const visitor =
    typeof body?.visitor === "string" && body.visitor.length <= 128
      ? body.visitor
      : null;
  const skip = Array.isArray(body?.skip)
    ? body.skip
        .map((value) => Number(value))
        .filter((value) => Number.isInteger(value) && value > 0)
        .slice(0, 64)
    : [];

  try {
    const result = await assignPayoutKey({ visitor, skip });
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("payout assign error", error);
    return NextResponse.json(
      {
        ok: false,
        reason: "error",
        message:
          "Could not reach the testnet RPC to assign a demo payout. The read-only simulation still works.",
      },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
