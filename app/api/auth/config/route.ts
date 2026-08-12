import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!url || !anonKey) return NextResponse.json({ configured: false });
  return NextResponse.json(
    { configured: true, url, anonKey },
    { headers: { "Cache-Control": "no-store" } },
  );
}
