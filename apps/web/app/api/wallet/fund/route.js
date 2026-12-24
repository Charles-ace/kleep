import { NextResponse } from "next/server";
import { fundWithFriendbot } from "@/lib/chain.js";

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
    const result = await fundWithFriendbot(body?.address);
    return NextResponse.json(result, {
      status: result.ok ? 200 : 400,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("friendbot error", error);
    return NextResponse.json(
      { ok: false, error: "Friendbot is busy. Try again in a moment." },
      { status: 502 },
    );
  }
}
