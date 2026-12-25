import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getSessionUser();
    return NextResponse.json({ user });
  } catch (err) {
    console.error("Session lookup error:", err);
    return NextResponse.json({ user: null }, { status: 500 });
  }
}
