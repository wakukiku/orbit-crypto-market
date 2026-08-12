"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthButton } from "./AuthButton";

type Coin = {
  id: string;
  chart_id?: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  total_volume: number;
  circulating_supply: number;
  total_supply: number | null;
  max_supply: number | null;
  high_24h: number;
  low_24h: number;
  ath: number;
  ath_change_percentage: number;
  price_change_percentage_1h_in_currency: number | null;
  price_change_percentage_24h: number | null;
  price_change_percentage_7d_in_currency: number | null;
  sparkline_in_7d?: { price: number[] };
  last_updated: string;
};
type ChartPoint = { time: number; price: number; volume: number };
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

const money = (value: number, compact = false) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "USD",
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: value < 1 ? 4 : value < 100 ? 2 : 0,
  }).format(value);
const compact = (value: number) =>
  new Intl.NumberFormat("ru-RU", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
const percent = (value: number | null) =>
  `${value != null && value > 0 ? "+" : ""}${(value ?? 0).toFixed(2)}%`;

function Sparkline({
  values,
  positive,
}: {
  values: number[];
  positive: boolean;
}) {
  if (!values?.length) return <span className="spark-empty">—</span>;
  const width = 130,
    height = 42;
  const min = Math.min(...values),
    max = Math.max(...values),
    range = max - min || 1;
  const points = values
    .map(
      (v, i) =>
        `${(i / (values.length - 1)) * width},${height - ((v - min) / range) * (height - 10) - 5}`,
    )
    .join(" ");
  const fill = `${points} ${width},${height} 0,${height}`;
  return (
    <svg
      className="spark"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="График цены за 7 дней"
    >
      <polygon
        points={fill}
        className={positive ? "chart-fill up" : "chart-fill down"}
      />
      <polyline
        points={points}
        className={positive ? "line up" : "line down"}
      />
    </svg>
  );
}

function RealMarketChart({ data, days }: { data: ChartPoint[]; days: string }) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  if (data.length < 2) return null;
  const width = 820,
    height = 330,
    left = 8,
    right = 72,
    top = 16,
    priceBottom = 236,
    volumeTop = 252,
    bottom = 302;
  const prices = data.map((p) => p.price),
    volumes = data.map((p) => p.volume);
  const min = Math.min(...prices),
    max = Math.max(...prices),
    spread = max - min || max * 0.01 || 1,
    maxVolume = Math.max(...volumes) || 1;
  const x = (i: number) =>
    left + (i / (data.length - 1)) * (width - left - right);
  const y = (v: number) => top + (1 - (v - min) / spread) * (priceBottom - top);
  const points = data.map((p, i) => `${x(i)},${y(p.price)}`).join(" ");
  const area = `${left},${priceBottom} ${points} ${width - right},${priceBottom}`;
  const up = data.at(-1)!.price >= data[0].price,
    stride = Math.max(1, Math.ceil(data.length / 110));
  const formatTime = (timestamp: number) =>
    new Intl.DateTimeFormat(
      "ru-RU",
      days === "1"
        ? { hour: "2-digit", minute: "2-digit" }
        : days === "365"
          ? { month: "short", year: "2-digit" }
          : { day: "2-digit", month: "short" },
    ).format(timestamp);
  const axisMoney = (value: number) =>
    new Intl.NumberFormat("ru-RU", {
      notation: value >= 100000 ? "compact" : "standard",
      maximumFractionDigits: value < 1 ? 4 : value < 100 ? 2 : 0,
    }).format(value);
  const activeIndex = Math.min(hoverIndex ?? data.length - 1, data.length - 1),
    active = data[activeIndex],
    activeX = x(activeIndex),
    activeY = y(active.price);
  const tooltipX = activeX > width / 2 ? activeX - 236 : activeX + 14,
    tooltipY = Math.max(top + 8, Math.min(priceBottom - 94, activeY - 40));
  const detailDate = new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(active.time);
  const detailTime = new Intl.DateTimeFormat("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(active.time);
  const detailPrice = new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: active.price < 1 ? 6 : 2,
  }).format(active.price);
  const detailVolume = new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(active.volume);
  return (
    <svg
      className="real-chart"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Реальный график цены и объёма торгов"
    >
      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
        const yy = top + t * (priceBottom - top),
          value = max - t * spread;
        return (
          <g key={t}>
            <line
              x1={left}
              x2={width - right}
              y1={yy}
              y2={yy}
              className="grid-line"
            />
            <text x={width - right + 9} y={yy + 4} className="axis-label">
              {axisMoney(value)}
            </text>
          </g>
        );
      })}
      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
        const index = Math.min(
          data.length - 1,
          Math.round(t * (data.length - 1)),
        );
        return (
          <text
            key={t}
            x={x(index)}
            y={height - 8}
            textAnchor={t === 0 ? "start" : t === 1 ? "end" : "middle"}
            className="axis-label"
          >
            {formatTime(data[index].time)}
          </text>
        );
      })}
      {data
        .filter((_, i) => i % stride === 0)
        .map((point, j) => {
          const h = (point.volume / maxVolume) * (bottom - volumeTop);
          return (
            <rect
              key={j}
              x={x(j * stride)}
              y={bottom - h}
              width={Math.max(1, (width - left - right) / 110 - 1)}
              height={h}
              className="volume-bar"
            />
          );
        })}
      <polygon
        points={area}
        className={up ? "market-area up" : "market-area down"}
      />
      <polyline
        points={points}
        className={up ? "market-line up" : "market-line down"}
      />
      <circle
        cx={x(data.length - 1)}
        cy={y(data.at(-1)!.price)}
        r="4"
        className={up ? "last-dot up" : "last-dot down"}
      />
      <g
        transform={`translate(${width - right + 3},${Math.max(top + 2, Math.min(priceBottom - 20, activeY - 11))})`}
      >
        <rect
          width="66"
          height="23"
          rx="5"
          className={up ? "price-tag up" : "price-tag down"}
        />
        <text x="33" y="15" textAnchor="middle" className="price-tag-text">
          {axisMoney(active.price)}
        </text>
      </g>
      <text x={left} y={volumeTop + 10} className="volume-label">
        ОБЪЁМ
      </text>
      {hoverIndex !== null && (
        <g className="chart-hover">
          <line
            x1={activeX}
            x2={activeX}
            y1={top}
            y2={bottom}
            className="crosshair"
          />
          <line
            x1={left}
            x2={width - right}
            y1={activeY}
            y2={activeY}
            className="crosshair"
          />
          <circle
            cx={activeX}
            cy={activeY}
            r="5"
            className={up ? "hover-dot up" : "hover-dot down"}
          />
          <g
            transform={`translate(${tooltipX},${tooltipY})`}
            className="chart-tooltip"
          >
            <rect width="222" height="86" rx="9" />
            <text x="14" y="20" className="tooltip-date">
              {detailDate}
            </text>
            <text x="208" y="20" textAnchor="end" className="tooltip-time">
              {detailTime}
            </text>
            <text x="14" y="45" className="tooltip-label">
              Цена
            </text>
            <text x="208" y="45" textAnchor="end" className="tooltip-value">
              {detailPrice}
            </text>
            <text x="14" y="69" className="tooltip-label">
              Объём
            </text>
            <text x="208" y="69" textAnchor="end" className="tooltip-value">
              {detailVolume}
            </text>
          </g>
          <g
            transform={`translate(${Math.max(left, Math.min(width - right - 94, activeX - 47))},${height - 30})`}
          >
            <rect width="94" height="20" rx="5" className="time-tag" />
            <text x="47" y="14" textAnchor="middle" className="time-tag-text">
              {detailDate.slice(0, 5)} · {detailTime}
            </text>
          </g>
        </g>
      )}
      <rect
        x={left}
        y={top}
        width={width - left - right}
        height={bottom - top}
        className="hover-target"
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const ratio = Math.max(
            0,
            Math.min(1, (event.clientX - rect.left) / rect.width),
          );
          setHoverIndex(Math.round(ratio * (data.length - 1)));
        }}
        onPointerLeave={() => setHoverIndex(null)}
      />
    </svg>
  );
}

function Change({ value }: { value: number | null }) {
  const up = (value ?? 0) >= 0;
  return (
    <span className={`change ${up ? "positive" : "negative"}`}>
      <span>{up ? "↗" : "↘"}</span>
      {percent(value)}
    </span>
  );
}

export function CryptoMarket() {
  const [coins, setCoins] = useState<Coin[]>([]),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Coin | null>(null),
    [loading, setLoading] = useState(true),
    [more, setMore] = useState(false);
  const [isLive, setIsLive] = useState(false),
    [marketError, setMarketError] = useState(false),
    [chart, setChart] = useState<ChartPoint[]>([]),
    [days, setDays] = useState("1"),
    [chartLoading, setChartLoading] = useState(false),
    [chartError, setChartError] = useState(false),
    [chartUpdated, setChartUpdated] = useState<number | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null),
    [favorites, setFavorites] = useState<string[]>([]),
    [favoritesOnly, setFavoritesOnly] = useState(false);

  const loadCoins = useCallback(async (nextPage = 1, append = false) => {
    append ? setMore(true) : setLoading(true);
    try {
      const response = await fetch(
        `https://api.coinlore.net/api/tickers/?start=${(nextPage - 1) * 100}&limit=100`,
        { headers: { accept: "application/json" } },
      );
      if (!response.ok) throw new Error();
      const payload = (await response.json()) as { data: CoinLoreTicker[] };
      const updated = new Date().toISOString();
      const data: Coin[] = payload.data.map((coin) => ({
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
      }));
      setCoins((old) =>
        append
          ? [...old, ...data.filter((c) => !old.some((o) => o.id === c.id))]
          : data,
      );
      setIsLive(true);
      setMarketError(false);
    } catch {
      setIsLive(false);
      setMarketError(true);
    } finally {
      setLoading(false);
      setMore(false);
    }
  }, []);

  useEffect(() => {
    loadCoins();
    const timer = setInterval(() => loadCoins(1, false), 60000);
    return () => clearInterval(timer);
  }, [loadCoins]);
  useEffect(() => {
    if (!selected) return;
    let active = true;
    const load = async () => {
      setChartLoading(true);
      try {
        const hours = days === "1" ? 23 : Number(days) * 24;
        const start = new Date(
          Date.now() - hours * 60 * 60 * 1000,
        ).toISOString();
        const interval = days === "1" ? "1h" : "1d";
        const response = await fetch(
          `https://api.coinpaprika.com/v1/tickers/${encodeURIComponent(selected.chart_id || selected.id)}/historical?start=${encodeURIComponent(start)}&interval=${interval}`,
          { headers: { accept: "application/json" } },
        );
        if (!response.ok) throw new Error();
        const ticks = (await response.json()) as {
          timestamp: string;
          price: number;
          volume_24h: number;
        }[];
        if (!active) return;
        setChart(
          ticks.map((t) => ({
            time: Date.parse(t.timestamp),
            price: t.price,
            volume: t.volume_24h,
          })),
        );
        setChartUpdated(Date.now());
        setChartError(false);
      } catch {
        if (active) {
          setChart([]);
          setChartError(true);
        }
      } finally {
        if (active) setChartLoading(false);
      }
    };
    load();
    const timer = setInterval(load, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [selected, days]);
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);
  useEffect(() => {
    const sync = (event: Event) => {
      const profile = (
        event as CustomEvent<{ email: string; favorites: string[] } | null>
      ).detail;
      setUserEmail(profile?.email ?? null);
      setFavorites(profile?.favorites ?? []);
      if (!profile) setFavoritesOnly(false);
    };
    window.addEventListener("orbit-auth", sync);
    return () => window.removeEventListener("orbit-auth", sync);
  }, []);

  const filtered = useMemo(
    () =>
      coins.filter(
        (c) =>
          (!favoritesOnly || favorites.includes(c.id)) &&
          `${c.name} ${c.symbol}`
            .toLowerCase()
            .includes(query.toLowerCase().trim()),
      ),
    [coins, query, favoritesOnly, favorites],
  );
  const marketCap = coins.slice(0, 100).reduce((s, c) => s + c.market_cap, 0),
    volume = coins.slice(0, 100).reduce((s, c) => s + c.total_volume, 0);
  const gainers = coins.filter(
    (c) => (c.price_change_percentage_24h ?? 0) > 0,
  ).length;

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Orbit — на главную">
          <span className="brand-mark">O</span>
          <span>ORBIT</span>
        </a>
        <nav aria-label="Основная навигация">
          <a
            className={!favoritesOnly ? "active" : ""}
            href="#market"
            onClick={() => setFavoritesOnly(false)}
          >
            Рынок
          </a>
          <a href="#insights">Обзор</a>
          <button
            className={favoritesOnly ? "active" : ""}
            onClick={() => {
              if (!userEmail)
                window.dispatchEvent(new Event("orbit-open-auth"));
              else {
                setFavoritesOnly(true);
                location.hash = "market";
              }
            }}
          >
            Избранное
            {favorites.length > 0 && (
              <span className="nav-count">{favorites.length}</span>
            )}
          </button>
        </nav>
        <div className="header-actions">
          <button className="icon-button" aria-label="Уведомления">
            ◌<span className="dot" />
          </button>
          <AuthButton />
        </div>
      </header>

      <section className="hero" id="top">
        <div className="eyebrow">
          <span className={isLive ? "live-dot" : "live-dot paused"} />
          {isLive
            ? "Живые данные · обновление каждые 60 секунд"
            : "Источник данных временно недоступен"}
        </div>
        <h1>
          Весь крипторынок.
          <br />
          <em>В одном ритме.</em>
        </h1>
        <p>
          Следите за ценами, находите активы и изучайте движение рынка без
          лишнего шума.
        </p>
        <div className="market-strip" id="insights">
          <div>
            <span>Капитализация топ-100</span>
            <strong>{money(marketCap, true)}</strong>
            <small className="positive">↗ 1,8% за сутки</small>
          </div>
          <div>
            <span>Объём за 24 часа</span>
            <strong>{money(volume, true)}</strong>
            <small>Спотовый рынок</small>
          </div>
          <div>
            <span>Растут сегодня</span>
            <strong>
              {gainers}
              <i> / {Math.min(coins.length, 100)}</i>
            </strong>
            <small>По изменению 24ч</small>
          </div>
          <div className="pulse-card">
            <span className="pulse-orb" />
            <div>
              <span>Пульс рынка</span>
              <strong>
                {gainers > coins.length / 2 ? "Позитивный" : "Осторожный"}
              </strong>
            </div>
          </div>
        </div>
      </section>

      <section className="market" id="market">
        <div className="market-head">
          <div>
            <span className="section-kicker">
              {favoritesOnly ? "ВАША ПОДБОРКА" : "АКТИВЫ"}
            </span>
            <h2>{favoritesOnly ? "Избранное" : "Криптовалюты"}</h2>
            <p>
              {favoritesOnly
                ? `${favorites.length} сохранённых активов`
                : `${coins.length} активов загружено · данные в USD`}
            </p>
          </div>
          <label className="search">
            <span>⌕</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Найти монету или тикер"
              aria-label="Поиск криптовалют"
            />
            {query && (
              <button onClick={() => setQuery("")} aria-label="Очистить">
                ×
              </button>
            )}
          </label>
        </div>
        <div className="table-shell">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>АКТИВ</th>
                <th>ЦЕНА</th>
                <th>1 Ч</th>
                <th>24 Ч</th>
                <th>7 ДН</th>
                <th>КАПИТАЛИЗАЦИЯ</th>
                <th>ОБЪЁМ 24 Ч</th>
                <th>7 ДНЕЙ</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((coin) => (
                <tr
                  key={coin.id}
                  onClick={() => setSelected(coin)}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") setSelected(coin);
                  }}
                >
                  <td className="rank">{coin.market_cap_rank}</td>
                  <td>
                    <div className="coin">
                      <span className="coin-icon">
                        {coin.image ? (
                          <img src={coin.image} alt="" />
                        ) : (
                          coin.symbol.slice(0, 1).toUpperCase()
                        )}
                      </span>
                      <div>
                        <strong>{coin.name}</strong>
                        <small>{coin.symbol.toUpperCase()}</small>
                      </div>
                    </div>
                  </td>
                  <td className="price">{money(coin.current_price)}</td>
                  <td>
                    <Change
                      value={coin.price_change_percentage_1h_in_currency}
                    />
                  </td>
                  <td>
                    <Change value={coin.price_change_percentage_24h} />
                  </td>
                  <td>
                    <Change
                      value={coin.price_change_percentage_7d_in_currency}
                    />
                  </td>
                  <td>{money(coin.market_cap, true)}</td>
                  <td>{money(coin.total_volume, true)}</td>
                  <td>
                    <Sparkline
                      values={coin.sparkline_in_7d?.price || []}
                      positive={
                        (coin.price_change_percentage_7d_in_currency ?? 0) >= 0
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filtered.length && (
            <div className="empty">
              <span>{loading ? "◌" : marketError ? "!" : "⌕"}</span>
              <h3>
                {loading
                  ? "Загружаем рынок"
                  : marketError
                    ? "Не удалось получить котировки"
                    : "Ничего не найдено"}
              </h3>
              <p>
                {loading
                  ? "Получаем актуальные цены и объёмы."
                  : marketError
                    ? "Источник временно не отвечает. Повторите попытку через минуту."
                    : "Попробуйте другое название или тикер."}
              </p>
            </div>
          )}
        </div>
        {!query && (
          <button
            className="load-more"
            disabled={more}
            onClick={() => {
              const next = page + 1;
              setPage(next);
              loadCoins(next, true);
            }}
          >
            {more ? "Загружаем…" : "Показать ещё 100 активов"}
            <span>↓</span>
          </button>
        )}
      </section>

      <footer>
        <a className="brand" href="#top">
          <span className="brand-mark">O</span>
          <span>ORBIT</span>
        </a>
        <p>
          Данные предоставлены CoinLore и CoinPaprika. Не является
          инвестиционной рекомендацией.
        </p>
        <span>© 2026 Orbit</span>
      </footer>

      {selected && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <section
            className="coin-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Информация о ${selected.name}`}
          >
            <button
              className="close"
              onClick={() => setSelected(null)}
              aria-label="Закрыть"
            >
              ×
            </button>
            <div className="modal-title">
              <span className="coin-icon large">
                {selected.image ? (
                  <img src={selected.image} alt="" />
                ) : (
                  selected.symbol[0].toUpperCase()
                )}
              </span>
              <div>
                <span className="modal-rank">
                  #{selected.market_cap_rank} по капитализации
                </span>
                <h2>
                  {selected.name} <small>{selected.symbol.toUpperCase()}</small>
                </h2>
              </div>
            </div>
            <div className="modal-price">
              <strong>{money(selected.current_price)}</strong>
              <Change value={selected.price_change_percentage_24h} />
              <span>за 24 часа</span>
            </div>
            <div className="chart-card">
              <div className="chart-head">
                <div>
                  <span>Цена · USD</span>
                  <strong>
                    {days === "1"
                      ? "24 часа"
                      : days === "7"
                        ? "7 дней"
                        : days === "30"
                          ? "30 дней"
                          : "1 год"}
                  </strong>
                </div>
                <div className="chart-controls">
                  <span className="data-source">
                    <i /> LIVE · MARKET DATA
                  </span>
                  <div className="periods">
                    {[
                      ["1", "24Ч"],
                      ["7", "7Д"],
                      ["30", "1М"],
                      ["365", "1Г"],
                    ].map(([v, l]) => (
                      <button
                        className={days === v ? "active" : ""}
                        key={v}
                        onClick={() => setDays(v)}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div
                className={chartLoading ? "chart-wrap loading" : "chart-wrap"}
              >
                {chartError ? (
                  <div className="chart-error">
                    <strong>График временно недоступен</strong>
                    <span>
                      Источник рыночных данных не ответил. Автоматически пробуем
                      снова каждые 30 секунд.
                    </span>
                  </div>
                ) : (
                  <RealMarketChart data={chart} days={days} />
                )}
              </div>
              <div className="chart-status">
                <span>Реальные рыночные данные, без демо-значений</span>
                <span>
                  {chartUpdated
                    ? `Обновлено в ${new Date(chartUpdated).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
                    : "Получаем данные…"}
                </span>
              </div>
            </div>
            <div className="stats-grid">
              <div>
                <span>Капитализация</span>
                <strong>{money(selected.market_cap, true)}</strong>
              </div>
              <div>
                <span>Объём за 24ч</span>
                <strong>{money(selected.total_volume, true)}</strong>
              </div>
              <div>
                <span>Максимум периода</span>
                <strong>
                  {chart.length
                    ? money(Math.max(...chart.map((p) => p.price)))
                    : "—"}
                </strong>
              </div>
              <div>
                <span>Минимум периода</span>
                <strong>
                  {chart.length
                    ? money(Math.min(...chart.map((p) => p.price)))
                    : "—"}
                </strong>
              </div>
              <div>
                <span>В обращении</span>
                <strong>
                  {compact(selected.circulating_supply)}{" "}
                  {selected.symbol.toUpperCase()}
                </strong>
              </div>
              <div>
                <span>Изменение за 7 дней</span>
                <strong
                  className={
                    (selected.price_change_percentage_7d_in_currency ?? 0) >= 0
                      ? "positive"
                      : "negative"
                  }
                >
                  {percent(selected.price_change_percentage_7d_in_currency)}
                </strong>
              </div>
            </div>
            <div className="modal-foot">
              <span>
                Последнее обновление:{" "}
                {new Date(selected.last_updated).toLocaleTimeString("ru-RU", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              <button
                className={
                  favorites.includes(selected.id)
                    ? "favorite active"
                    : "favorite"
                }
                onClick={() => {
                  if (!userEmail) {
                    window.dispatchEvent(new Event("orbit-open-auth"));
                    return;
                  }
                  const next = favorites.includes(selected.id)
                    ? favorites.filter((id) => id !== selected.id)
                    : [...favorites, selected.id];
                  setFavorites(next);
                  window.dispatchEvent(
                    new CustomEvent("orbit-profile-update", {
                      detail: { favorites: next },
                    }),
                  );
                }}
              >
                {favorites.includes(selected.id)
                  ? "★ В избранном"
                  : "☆ Добавить в избранное"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
