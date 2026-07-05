import { logger } from "../logger";
import { cached } from "./cache";

export type RawCandle = {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type QuoteData = {
  symbol: string;
  price: number;
  previousClose: number;
  change: number;
  changePercent: number;
  dayHigh: number;
  dayLow: number;
  volume: number;
  asOf: string;
};

type YahooChartResponse = {
  chart: {
    result:
      | Array<{
          meta: {
            symbol: string;
            regularMarketPrice?: number;
            previousClose?: number;
            chartPreviousClose?: number;
            regularMarketDayHigh?: number;
            regularMarketDayLow?: number;
            regularMarketVolume?: number;
            regularMarketTime?: number;
          };
          timestamp?: number[];
          indicators: {
            quote: Array<{
              open: Array<number | null>;
              high: Array<number | null>;
              low: Array<number | null>;
              close: Array<number | null>;
              volume: Array<number | null>;
            }>;
          };
        }>
      | null;
    error: { code: string; description: string } | null;
  };
};

const YAHOO_RANGE: Record<string, string> = {
  "1mo": "1mo",
  "3mo": "3mo",
  "6mo": "6mo",
  "1y": "1y",
  "2y": "2y",
};

async function fetchChart(symbol: string, range: string) {
  const yahooRange = YAHOO_RANGE[range] ?? "6mo";
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol,
  )}?range=${yahooRange}&interval=1d`;

  const response = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(
      `Yahoo Finance request failed for ${symbol}: ${response.status} ${response.statusText}`,
    );
  }

  const data = (await response.json()) as YahooChartResponse;

  if (data.chart.error) {
    throw new Error(
      `Yahoo Finance error for ${symbol}: ${data.chart.error.description}`,
    );
  }

  const result = data.chart.result?.[0];
  if (!result) {
    throw new Error(`No chart data returned for ${symbol}`);
  }

  return result;
}

function toCandles(result: Awaited<ReturnType<typeof fetchChart>>): RawCandle[] {
  const timestamps = result.timestamp ?? [];
  const quote = result.indicators.quote[0];
  if (!quote) return [];

  const candles: RawCandle[] = [];
  for (let i = 0; i < timestamps.length; i++) {
    const open = quote.open[i];
    const high = quote.high[i];
    const low = quote.low[i];
    const close = quote.close[i];
    const volume = quote.volume[i];

    if (
      open == null ||
      high == null ||
      low == null ||
      close == null ||
      volume == null
    ) {
      continue;
    }

    candles.push({
      date: new Date(timestamps[i]! * 1000).toISOString().slice(0, 10),
      open,
      high,
      low,
      close,
      volume,
    });
  }

  return candles;
}

export async function getHistory(
  symbol: string,
  range: string,
): Promise<RawCandle[]> {
  return cached(`history:${symbol}:${range}`, 60_000, async () => {
    const result = await fetchChart(symbol, range);
    return toCandles(result);
  });
}

export async function getQuote(symbol: string): Promise<QuoteData> {
  return cached(`quote:${symbol}`, 30_000, async () => {
    const result = await fetchChart(symbol, "1mo");
    const meta = result.meta;
    const candles = toCandles(result);
    const last = candles[candles.length - 1];

    const price = meta.regularMarketPrice ?? last?.close ?? 0;
    const previousClose =
      meta.previousClose ?? meta.chartPreviousClose ?? candles[candles.length - 2]?.close ?? price;
    const change = price - previousClose;
    const changePercent = previousClose !== 0 ? (change / previousClose) * 100 : 0;

    return {
      symbol: meta.symbol,
      price,
      previousClose,
      change,
      changePercent,
      dayHigh: meta.regularMarketDayHigh ?? last?.high ?? price,
      dayLow: meta.regularMarketDayLow ?? last?.low ?? price,
      volume: meta.regularMarketVolume ?? last?.volume ?? 0,
      asOf: meta.regularMarketTime
        ? new Date(meta.regularMarketTime * 1000).toISOString()
        : new Date().toISOString(),
    };
  });
}

export async function getQuoteSafe(symbol: string): Promise<QuoteData | null> {
  try {
    return await getQuote(symbol);
  } catch (err) {
    logger.warn({ err, symbol }, "Failed to fetch quote from Yahoo Finance");
    return null;
  }
}
