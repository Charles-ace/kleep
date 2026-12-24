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
    const rawVisitor = searchParams.get("visitor");
    const visitor =
      rawVisitor && rawVisitor.length <= 128 ? rawVisitor : null;
    const skip = (searchParams.get("skip") ?? "")
      .split(",")
      .map((value) => Number(value))
      .filter((value) => Number.isInteger(value) && value > 0)
      .slice(0, 64);
    const data = await getAppState({ address, visitor, skip });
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
