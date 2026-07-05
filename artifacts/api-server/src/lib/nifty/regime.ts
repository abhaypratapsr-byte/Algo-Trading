import type { RawCandle } from "./yahooFinance";
import type { Indicators } from "./indicators";

export type Regime =
  | "strong_bull"
  | "weak_bull"
  | "sideways"
  | "weak_bear"
  | "strong_bear"
  | "high_volatility";

export type RegimeResult = {
  regime: Regime;
  trendStrength: number;
  volatilityAnnualized: number;
  description: string;
};

function annualizedVolatility(candles: RawCandle[], lookback: number): number {
  const slice = candles.slice(-lookback - 1);
  const returns: number[] = [];
  for (let i = 1; i < slice.length; i++) {
    returns.push(Math.log(slice[i]!.close / slice[i - 1]!.close));
  }
  if (returns.length < 2) return 0;
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance =
    returns.reduce((sum, r) => sum + (r - mean) ** 2, 0) / (returns.length - 1);
  const dailyStd = Math.sqrt(variance);
  return dailyStd * Math.sqrt(252) * 100;
}

export function classifyRegime(
  candles: RawCandle[],
  indicators: Indicators,
): RegimeResult {
  const volatility = annualizedVolatility(candles, 20);
  const trendStrength = indicators.adx14;
  const priceAboveEma50 = indicators.close > indicators.ema50;
  const priceAboveEma200 = indicators.close > indicators.ema200;
  const ema50AboveEma200 = indicators.ema50 > indicators.ema200;

  const highVolThreshold = 22;

  let regime: Regime;
  let description: string;

  if (volatility >= highVolThreshold && trendStrength < 25) {
    regime = "high_volatility";
    description = `Annualized volatility is elevated at ${volatility.toFixed(
      1,
    )}% with no dominant trend (ADX ${trendStrength.toFixed(
      1,
    )}). Expect choppy, unpredictable price swings.`;
  } else if (priceAboveEma50 && priceAboveEma200 && ema50AboveEma200 && trendStrength >= 25) {
    regime = "strong_bull";
    description = `Price is trading above both the 50 and 200-day EMA with a rising trend structure and ADX at ${trendStrength.toFixed(
      1,
    )}, indicating a well-established uptrend.`;
  } else if (priceAboveEma50 && priceAboveEma200) {
    regime = "weak_bull";
    description = `Price holds above both major EMAs but trend strength is modest (ADX ${trendStrength.toFixed(
      1,
    )}). The uptrend lacks strong conviction.`;
  } else if (!priceAboveEma50 && !priceAboveEma200 && !ema50AboveEma200 && trendStrength >= 25) {
    regime = "strong_bear";
    description = `Price is trading below both major EMAs with a declining trend structure and ADX at ${trendStrength.toFixed(
      1,
    )}, indicating a well-established downtrend. Not suitable for long entries.`;
  } else if (!priceAboveEma50 && !priceAboveEma200) {
    regime = "weak_bear";
    description = `Price holds below both major EMAs but trend strength is modest (ADX ${trendStrength.toFixed(
      1,
    )}). Downward pressure without strong conviction.`;
  } else {
    regime = "sideways";
    description = `Price is mixed relative to the 50 and 200-day EMAs with weak trend strength (ADX ${trendStrength.toFixed(
      1,
    )}). The market lacks clear directional bias.`;
  }

  return {
    regime,
    trendStrength,
    volatilityAnnualized: volatility,
    description,
  };
}
