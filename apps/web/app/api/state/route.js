import { NextResponse } from "next/server";
import { getAppState, isValidPublicKey } from "@/lib/chain.js";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawAddress = searchParams.get("address");
    const address =
      rawAddress && isValidPublicKey(rawAddress) ? rawAddress : null;
    const data = await getAppState({ address });
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("state error", error);
    return NextResponse.json(
      { error: "Could not read live testnet state right now." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
