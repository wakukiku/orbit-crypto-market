import { NextRequest, NextResponse } from "next/server";

type CoinLoreTicker = {
  id: string;
  symbol: string;
  name: string;
  nameid: string;
  rank: number;
  price_usd: string;
  percent_change_1h: string;
  percent_change_24h: string;
  percent_change_7d: string;
  market_cap_usd: string;
  volume24: number;
  csupply: string;
  tsupply: string;
  msupply: string;
};

export async function GET(request: NextRequest) {
  const page = Math.max(
    1,
    Math.min(100, Number(request.nextUrl.searchParams.get("page")) || 1),
  );
  try {
    const response = await fetch(
      `https://api.coinlore.net/api/tickers/?start=${(page - 1) * 100}&limit=100`,
      {
        headers: {
          accept: "application/json",
          "user-agent": "OrbitMarket/1.0",
        },
        cache: "no-store",
      },
    );
    if (!response.ok) throw new Error();
    const payload = (await response.json()) as { data: CoinLoreTicker[] };
    const updated = new Date().toISOString();
    return NextResponse.json(
      payload.data.map((coin) => ({
        id: coin.id,
        chart_id: `${coin.symbol.toLowerCase()}-${coin.nameid}`,
        symbol: coin.symbol.toLowerCase(),
        name: coin.name,
        image: `https://c2.coinlore.com/img/25x25/${coin.nameid}.png`,
        current_price: Number(coin.price_usd),
        market_cap: Number(coin.market_cap_usd),
        market_cap_rank: Number(coin.rank),
        total_volume: Number(coin.volume24),
        circulating_supply: Number(coin.csupply),
        total_supply: Number(coin.tsupply) || null,
        max_supply: Number(coin.msupply) || null,
        high_24h: 0,
        low_24h: 0,
        ath: 0,
        ath_change_percentage: 0,
        price_change_percentage_1h_in_currency: Number(coin.percent_change_1h),
        price_change_percentage_24h: Number(coin.percent_change_24h),
        price_change_percentage_7d_in_currency: Number(coin.percent_change_7d),
        last_updated: updated,
      })),
      {
        headers: {
          "Cache-Control": "public, s-maxage=45, stale-while-revalidate=120",
        },
      },
    );
  } catch {
    return NextResponse.json({ error: "market_unavailable" }, { status: 503 });
  }
}
