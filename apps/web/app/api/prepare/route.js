import { NextResponse } from "next/server";
import { prepareAction } from "@/lib/chain.js";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request." },
      { status: 400 },
    );
  }
  try {
    const result = await prepareAction({
      action: body?.action,
      source: body?.source,
      policyId: body?.policyId === undefined ? undefined : Number(body.policyId),
      windowStart:
        body?.windowStart === undefined ? undefined : Number(body.windowStart),
    });
    return NextResponse.json(result, {
      status: result.ok ? 200 : result.code === null ? 400 : 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("prepare error", error);
    const message = String(error?.message ?? error);
    const match = message.match(/Error\(Contract,\s*#(\d+)\)/);
    if (match) {
      // prepareTransaction can throw when it re-simulates a state-dependent
      // failure (for example, another claim landed between our two calls).
      return NextResponse.json(
        {
          ok: false,
          code: Number(match[1]),
          name: "ContractError",
          message: `Contract rejected the transaction (#${match[1]}).`,
          raw: message,
        },
        { status: 200, headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json(
      { ok: false, error: "Could not prepare the transaction on testnet." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
