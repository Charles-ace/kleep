import { NextResponse } from "next/server";
import { simulateClaimFromSession } from "@/lib/chain.js";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, name: "BadRequest", message: "Invalid request.", raw: "" },
      { status: 400 },
    );
  }
  try {
    const result = await simulateClaimFromSession({
      policyId: Number(body?.policyId),
      windowStart: Number(body?.windowStart),
    });
    return NextResponse.json(result, {
      status: result.ok || result.name !== "BadRequest" ? 200 : 400,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("simulate-claim error", error);
    return NextResponse.json(
      {
        ok: false,
        name: "NetworkError",
        message: "Could not reach the testnet RPC. Try again.",
        raw: String(error),
      },
      { status: 502 },
    );
  }
}
