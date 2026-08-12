import { NextRequest, NextResponse } from "next/server";

type Tick = { timestamp: string; price: number; volume_24h: number };

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const days = ["1", "7", "30", "365"].includes(
    request.nextUrl.searchParams.get("days") || "",
  )
    ? request.nextUrl.searchParams.get("days")!
    : "1";
  const hours = days === "1" ? 23 : Number(days) * 24;
  const start = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
  const interval = days === "1" ? "1h" : "1d";
  try {
    const url = `https://api.coinpaprika.com/v1/tickers/${encodeURIComponent(id)}/historical?start=${encodeURIComponent(start)}&interval=${interval}`;
    const response = await fetch(url, {
      headers: { accept: "application/json", "user-agent": "OrbitMarket/1.0" },
      cache: "no-store",
    });
    if (!response.ok) throw new Error();
    const ticks = (await response.json()) as Tick[];
    return NextResponse.json(
      {
        prices: ticks.map((t) => [Date.parse(t.timestamp), t.price]),
        volumes: ticks.map((t) => [Date.parse(t.timestamp), t.volume_24h]),
        fetchedAt: Date.now(),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=180",
        },
      },
    );
  } catch {
    return NextResponse.json({ error: "chart_unavailable" }, { status: 503 });
  }
}
