import { NextResponse } from "next/server";
import { getKusdBalance, isValidPublicKey } from "@/lib/chain.js";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const address = searchParams.get("address");
    if (!address || !isValidPublicKey(address)) {
      return NextResponse.json(
        { ok: false, error: "Invalid Stellar address." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    const result = await getKusdBalance(address);
    return NextResponse.json(result, {
      status: result.ok ? 200 : 400,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("balance error", error);
    return NextResponse.json(
      { ok: false, error: "Could not read the KUSD balance right now." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
