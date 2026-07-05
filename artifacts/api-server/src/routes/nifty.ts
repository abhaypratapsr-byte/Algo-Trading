import { Router, type IRouter } from "express";
import {
  GetNiftyQuoteResponse,
  GetNiftyHistoryQueryParams,
  GetNiftyHistoryResponse,
  GetNiftyIndicatorsResponse,
  GetNiftyRegimeResponse,
  GetNiftySignalResponse,
  GetNiftyBreadthResponse,
  GetNiftyConstituentsResponse,
} from "@workspace/api-zod";
import { getHistory, getQuote, getQuoteSafe } from "../lib/nifty/yahooFinance";
import { computeIndicators } from "../lib/nifty/indicators";
import { classifyRegime } from "../lib/nifty/regime";
import { computeSignal } from "../lib/nifty/signal";
import { TRACKED_CONSTITUENTS } from "../lib/nifty/constituents";
import { cached } from "../lib/nifty/cache";

const NIFTY_SYMBOL = "^NSEI";
const router: IRouter = Router();

router.get("/nifty/quote", async (req, res): Promise<void> => {
  try {
    const quote = await getQuote(NIFTY_SYMBOL);
    res.json(GetNiftyQuoteResponse.parse(quote));
  } catch (err) {
    req.log.error({ err }, "Failed to fetch NIFTY quote");
    res.status(502).json({ error: "Failed to fetch live NIFTY 50 quote" });
  }
});

router.get("/nifty/history", async (req, res): Promise<void> => {
  const parsed = GetNiftyHistoryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  try {
    const candles = await getHistory(NIFTY_SYMBOL, parsed.data.range);
    res.json(
      GetNiftyHistoryResponse.parse({ symbol: NIFTY_SYMBOL, candles }),
    );
  } catch (err) {
    req.log.error({ err }, "Failed to fetch NIFTY history");
    res.status(502).json({ error: "Failed to fetch NIFTY 50 historical data" });
  }
});

async function loadIndicatorContext() {
  const candles = await getHistory(NIFTY_SYMBOL, "2y");
  if (candles.length < 30) {
    throw new Error("Insufficient historical data to compute indicators");
  }
  const indicators = computeIndicators(candles);
  const regime = classifyRegime(candles, indicators);
  return { candles, indicators, regime };
}

router.get("/nifty/indicators", async (req, res): Promise<void> => {
  try {
    const { indicators } = await loadIndicatorContext();
    res.json(GetNiftyIndicatorsResponse.parse(indicators));
  } catch (err) {
    req.log.error({ err }, "Failed to compute NIFTY indicators");
    res.status(502).json({ error: "Failed to compute NIFTY 50 indicators" });
  }
});

router.get("/nifty/regime", async (req, res): Promise<void> => {
  try {
    const { regime } = await loadIndicatorContext();
    res.json(GetNiftyRegimeResponse.parse(regime));
  } catch (err) {
    req.log.error({ err }, "Failed to classify NIFTY regime");
    res.status(502).json({ error: "Failed to classify NIFTY 50 market regime" });
  }
});

router.get("/nifty/signal", async (req, res): Promise<void> => {
  try {
    const { indicators, regime } = await loadIndicatorContext();
    const signal = computeSignal(indicators, regime);
    res.json(GetNiftySignalResponse.parse(signal));
  } catch (err) {
    req.log.error({ err }, "Failed to compute NIFTY signal");
    res.status(502).json({ error: "Failed to compute NIFTY 50 trade signal" });
  }
});

router.get("/nifty/constituents", async (req, res): Promise<void> => {
  try {
    const constituents = await cached(
      "constituents:list",
      30_000,
      async () => {
        const results = await Promise.all(
          TRACKED_CONSTITUENTS.map(async (c) => {
            const quote = await getQuoteSafe(c.symbol);
            if (!quote) return null;
            return {
              symbol: c.symbol,
              name: c.name,
              sector: c.sector,
              price: quote.price,
              changePercent: quote.changePercent,
            };
          }),
        );
        return results.filter(
          (r): r is NonNullable<typeof r> => r !== null,
        );
      },
    );

    res.json(GetNiftyConstituentsResponse.parse({ constituents }));
  } catch (err) {
    req.log.error({ err }, "Failed to fetch NIFTY constituents");
    res.status(502).json({ error: "Failed to fetch tracked constituent quotes" });
  }
});

router.get("/nifty/breadth", async (req, res): Promise<void> => {
  try {
    const constituents = await cached(
      "constituents:list",
      30_000,
      async () => {
        const results = await Promise.all(
          TRACKED_CONSTITUENTS.map(async (c) => {
            const quote = await getQuoteSafe(c.symbol);
            if (!quote) return null;
            return {
              symbol: c.symbol,
              name: c.name,
              sector: c.sector,
              price: quote.price,
              changePercent: quote.changePercent,
            };
          }),
        );
        return results.filter(
          (r): r is NonNullable<typeof r> => r !== null,
        );
      },
    );

    const advancing = constituents.filter((c) => c.changePercent > 0).length;
    const declining = constituents.filter((c) => c.changePercent < 0).length;
    const unchanged = constituents.length - advancing - declining;

    const sectorMap = new Map<string, number[]>();
    for (const c of constituents) {
      const list = sectorMap.get(c.sector) ?? [];
      list.push(c.changePercent);
      sectorMap.set(c.sector, list);
    }

    const sectorSummary = Array.from(sectorMap.entries()).map(
      ([sector, changes]) => ({
        sector,
        avgChangePercent:
          changes.reduce((a, b) => a + b, 0) / changes.length,
      }),
    );

    res.json(
      GetNiftyBreadthResponse.parse({
        advancing,
        declining,
        unchanged,
        totalTracked: constituents.length,
        breadthPercent:
          constituents.length > 0 ? (advancing / constituents.length) * 100 : 0,
        sectorSummary,
        asOf: new Date().toISOString(),
      }),
    );
  } catch (err) {
    req.log.error({ err }, "Failed to compute NIFTY breadth");
    res.status(502).json({ error: "Failed to compute market breadth" });
  }
});

export default router;
