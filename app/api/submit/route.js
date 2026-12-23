import { NextResponse } from "next/server";
import { submitSignedXdr } from "@/lib/chain.js";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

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
  if (typeof body?.xdr !== "string" || body.xdr.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Missing signed transaction." },
      { status: 400 },
    );
  }
  try {
    const result = await submitSignedXdr(body.xdr);
    return NextResponse.json(result, {
      status: result.ok || result.status === "PENDING" ? 200 : 400,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("submit error", error);
    return NextResponse.json(
      { ok: false, error: "Could not submit the transaction to testnet." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
