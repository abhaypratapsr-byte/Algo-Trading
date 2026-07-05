import type { Indicators } from "./indicators";
import type { RegimeResult } from "./regime";

export type SignalFactor = {
  name: string;
  passed: boolean;
  detail: string;
  weight: number;
};

export type SignalResult = {
  decision: "BUY" | "NO_TRADE";
  confidence: number;
  score: number;
  maxScore: number;
  reasoning: string;
  suggestedStopLoss: number;
  suggestedTarget: number;
  riskRewardRatio: number;
  factors: SignalFactor[];
  asOf: string;
};

const DECISION_THRESHOLD = 0.65;

export function computeSignal(
  indicators: Indicators,
  regime: RegimeResult,
): SignalResult {
  const factors: SignalFactor[] = [];

  const trendAligned = indicators.close > indicators.ema50 && indicators.ema50 > indicators.ema200;
  factors.push({
    name: "Trend alignment",
    passed: trendAligned,
    detail: trendAligned
      ? `Price (${indicators.close.toFixed(2)}) is above the 50-EMA (${indicators.ema50.toFixed(
          2,
        )}), which is above the 200-EMA — a bullish stack.`
      : `Price/EMA stack is not bullishly aligned. Price ${indicators.close.toFixed(
          2,
        )}, 50-EMA ${indicators.ema50.toFixed(2)}, 200-EMA ${indicators.ema200.toFixed(2)}.`,
    weight: 20,
  });

  const healthyMomentum = indicators.rsi14 >= 45 && indicators.rsi14 <= 70;
  factors.push({
    name: "RSI momentum",
    passed: healthyMomentum,
    detail: `RSI(14) is ${indicators.rsi14.toFixed(1)}. ${
      healthyMomentum
        ? "Sits in the healthy bullish zone (45-70), showing constructive momentum without being overbought."
        : indicators.rsi14 > 70
          ? "Above 70 — momentum is overbought, raising pullback risk."
          : "Below 45 — momentum is not yet confirming a bullish move."
    }`,
    weight: 15,
  });

  const macdBullish = indicators.macd > indicators.macdSignal && indicators.macdHistogram > 0;
  factors.push({
    name: "MACD crossover",
    passed: macdBullish,
    detail: macdBullish
      ? `MACD line (${indicators.macd.toFixed(2)}) is above the signal line (${indicators.macdSignal.toFixed(
          2,
        )}) with a positive histogram, confirming bullish momentum.`
      : `MACD line (${indicators.macd.toFixed(2)}) is not confirming bullish momentum against the signal line (${indicators.macdSignal.toFixed(
          2,
        )}).`,
    weight: 15,
  });

  const supertrendBullish = indicators.supertrendDirection === "bullish";
  factors.push({
    name: "Supertrend direction",
    passed: supertrendBullish,
    detail: supertrendBullish
      ? `Supertrend is in bullish mode at ${indicators.supertrend.toFixed(2)}, below current price.`
      : `Supertrend is in bearish mode at ${indicators.supertrend.toFixed(2)}, above current price.`,
    weight: 15,
  });

  const trending = indicators.adx14 >= 20;
  factors.push({
    name: "Trend strength (ADX)",
    passed: trending,
    detail: `ADX(14) is ${indicators.adx14.toFixed(1)}. ${
      trending
        ? "Above 20, indicating a genuine trend is in force."
        : "Below 20, indicating a weak or absent trend — signals are less reliable here."
    }`,
    weight: 10,
  });

  const aboveVwap = indicators.close > indicators.vwap;
  factors.push({
    name: "Above VWAP",
    passed: aboveVwap,
    detail: aboveVwap
      ? `Price is trading above the 20-day volume-weighted average price (${indicators.vwap.toFixed(
          2,
        )}), showing buyers in control.`
      : `Price is trading below the 20-day volume-weighted average price (${indicators.vwap.toFixed(
          2,
        )}), showing sellers in control.`,
    weight: 10,
  });

  const atrPercent = (indicators.atr14 / indicators.close) * 100;
  const acceptableVolatility = atrPercent < 2.2 && regime.regime !== "high_volatility";
  factors.push({
    name: "Volatility check",
    passed: acceptableVolatility,
    detail: `ATR(14) is ${atrPercent.toFixed(2)}% of price. ${
      acceptableVolatility
        ? "Volatility is within a manageable range for a disciplined long entry."
        : "Volatility is elevated, widening stops and reducing edge."
    }`,
    weight: 10,
  });

  const notOverextended = indicators.close < indicators.bollingerUpper * 1.02;
  factors.push({
    name: "Not overextended",
    passed: notOverextended,
    detail: notOverextended
      ? `Price is within a reasonable distance of the upper Bollinger Band (${indicators.bollingerUpper.toFixed(
          2,
        )}), not chasing an extended move.`
      : `Price is stretched well beyond the upper Bollinger Band (${indicators.bollingerUpper.toFixed(
          2,
        )}), raising the risk of a mean-reversion pullback.`,
    weight: 5,
  });

  const score = factors.reduce((sum, f) => sum + (f.passed ? f.weight : 0), 0);
  const maxScore = factors.reduce((sum, f) => sum + f.weight, 0);
  const confidence = score / maxScore;

  const regimeBlocksTrade =
    regime.regime === "strong_bear" || regime.regime === "high_volatility";

  const decision: "BUY" | "NO_TRADE" =
    confidence >= DECISION_THRESHOLD && !regimeBlocksTrade ? "BUY" : "NO_TRADE";

  const stopLoss = indicators.close - 1.5 * indicators.atr14;
  const target = indicators.close + 2.5 * indicators.atr14;
  const riskRewardRatio =
    indicators.close - stopLoss !== 0
      ? (target - indicators.close) / (indicators.close - stopLoss)
      : 0;

  const failedFactors = factors.filter((f) => !f.passed).map((f) => f.name);

  let reasoning: string;
  if (decision === "BUY") {
    reasoning = `${factors.filter((f) => f.passed).length}/${
      factors.length
    } factors are aligned bullishly with ${(confidence * 100).toFixed(
      0,
    )}% composite confidence, above the ${(DECISION_THRESHOLD * 100).toFixed(
      0,
    )}% threshold required for a BUY signal. Market regime is "${regime.regime.replace(
      /_/g,
      " ",
    )}", which does not block a long entry.`;
  } else if (regimeBlocksTrade) {
    reasoning = `Composite confidence is ${(confidence * 100).toFixed(
      0,
    )}%, but the current market regime ("${regime.regime.replace(
      /_/g,
      " ",
    )}") disqualifies long entries regardless of factor score. This is a NO-TRADE per the long-only, high-conviction-only mandate.`;
  } else {
    reasoning = `Only ${(confidence * 100).toFixed(
      0,
    )}% composite confidence, below the ${(DECISION_THRESHOLD * 100).toFixed(
      0,
    )}% threshold required for a BUY signal. Weak or failing factors: ${failedFactors.join(
      ", ",
    ) || "none — borderline score"}. Per a disciplined long-only mandate, no trade is preferable to a low-quality one.`;
  }

  return {
    decision,
    confidence,
    score,
    maxScore,
    reasoning,
    suggestedStopLoss: stopLoss,
    suggestedTarget: target,
    riskRewardRatio,
    factors,
    asOf: indicators.asOf,
  };
}
