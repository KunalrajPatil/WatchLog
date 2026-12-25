import { NextResponse } from "next/server";
import { client, ensureDatabaseReady } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureDatabaseReady();
    await client.execute("SELECT 1");
    return NextResponse.json({ status: "ok", db: "connected" });
  } catch (err) {
    console.error("Health check failed:", err);
    return NextResponse.json(
      { status: "error", db: "disconnected" },
      { status: 500 }
    );
  }
}
