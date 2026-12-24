import { NextResponse } from "next/server";
import { getLivePrices } from "@/lib/chain.js";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET() {
  try {
    const data = await getLivePrices();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("prices error", error);
    return NextResponse.json(
      { error: "Could not read the live testnet prices right now." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
