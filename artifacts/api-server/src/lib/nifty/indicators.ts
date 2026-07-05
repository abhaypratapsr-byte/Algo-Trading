import type { RawCandle } from "./yahooFinance";

export type Indicators = {
  asOf: string;
  close: number;
  ema20: number;
  ema50: number;
  ema200: number;
  sma20: number;
  sma50: number;
  rsi14: number;
  macd: number;
  macdSignal: number;
  macdHistogram: number;
  adx14: number;
  atr14: number;
  bollingerUpper: number;
  bollingerMiddle: number;
  bollingerLower: number;
  vwap: number;
  supertrend: number;
  supertrendDirection: "bullish" | "bearish";
  donchianUpper: number;
  donchianLower: number;
};

function ema(values: number[], period: number): number[] {
  const k = 2 / (period + 1);
  const result: number[] = [];
  let prev = values[0] ?? 0;
  result.push(prev);
  for (let i = 1; i < values.length; i++) {
    const value = values[i]! * k + prev * (1 - k);
    result.push(value);
    prev = value;
  }
  return result;
}

function sma(values: number[], period: number, index: number): number {
  const start = Math.max(0, index - period + 1);
  const slice = values.slice(start, index + 1);
  return slice.reduce((a, b) => a + b, 0) / slice.length;
}

function stddev(values: number[], period: number, index: number): number {
  const start = Math.max(0, index - period + 1);
  const slice = values.slice(start, index + 1);
  const mean = slice.reduce((a, b) => a + b, 0) / slice.length;
  const variance =
    slice.reduce((sum, v) => sum + (v - mean) ** 2, 0) / slice.length;
  return Math.sqrt(variance);
}

function wilderSmooth(values: number[], period: number): number[] {
  const result: number[] = [];
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    if (i < period) {
      sum += values[i]!;
      result.push(i === period - 1 ? sum / period : NaN);
    } else {
      const prev = result[i - 1]!;
      const smoothed = (prev * (period - 1) + values[i]!) / period;
      result.push(smoothed);
    }
  }
  return result;
}

function computeRsi(closes: number[], period: number): number[] {
  const gains: number[] = [0];
  const losses: number[] = [0];
  for (let i = 1; i < closes.length; i++) {
    const diff = closes[i]! - closes[i - 1]!;
    gains.push(Math.max(diff, 0));
    losses.push(Math.max(-diff, 0));
  }
  const avgGain = wilderSmooth(gains, period);
  const avgLoss = wilderSmooth(losses, period);
  return closes.map((_, i) => {
    const g = avgGain[i];
    const l = avgLoss[i];
    if (g === undefined || l === undefined || Number.isNaN(g) || Number.isNaN(l)) {
      return 50;
    }
    if (l === 0) return 100;
    const rs = g / l;
    return 100 - 100 / (1 + rs);
  });
}

function computeTrueRange(candles: RawCandle[]): number[] {
  return candles.map((c, i) => {
    if (i === 0) return c.high - c.low;
    const prevClose = candles[i - 1]!.close;
    return Math.max(
      c.high - c.low,
      Math.abs(c.high - prevClose),
      Math.abs(c.low - prevClose),
    );
  });
}

function computeAtr(candles: RawCandle[], period: number): number[] {
  const tr = computeTrueRange(candles);
  return wilderSmooth(tr, period).map((v, i) =>
    Number.isNaN(v) ? tr.slice(0, i + 1).reduce((a, b) => a + b, 0) / (i + 1) : v,
  );
}

function computeAdx(candles: RawCandle[], period: number): number[] {
  const plusDm: number[] = [0];
  const minusDm: number[] = [0];
  for (let i = 1; i < candles.length; i++) {
    const upMove = candles[i]!.high - candles[i - 1]!.high;
    const downMove = candles[i - 1]!.low - candles[i]!.low;
    plusDm.push(upMove > downMove && upMove > 0 ? upMove : 0);
    minusDm.push(downMove > upMove && downMove > 0 ? downMove : 0);
  }
  const tr = computeTrueRange(candles);
  const smoothTr = wilderSmooth(tr, period);
  const smoothPlusDm = wilderSmooth(plusDm, period);
  const smoothMinusDm = wilderSmooth(minusDm, period);

  const dx: number[] = candles.map((_, i) => {
    const trVal = smoothTr[i];
    const pDm = smoothPlusDm[i];
    const mDm = smoothMinusDm[i];
    if (
      trVal === undefined ||
      pDm === undefined ||
      mDm === undefined ||
      Number.isNaN(trVal) ||
      Number.isNaN(pDm) ||
      Number.isNaN(mDm) ||
      trVal === 0
    ) {
      return NaN;
    }
    const plusDi = (pDm / trVal) * 100;
    const minusDi = (mDm / trVal) * 100;
    const sum = plusDi + minusDi;
    if (sum === 0) return 0;
    return (Math.abs(plusDi - minusDi) / sum) * 100;
  });

  const validDx = dx.filter((v) => !Number.isNaN(v));
  const adxSmoothed = wilderSmooth(
    dx.map((v) => (Number.isNaN(v) ? 0 : v)),
    period,
  );
  return adxSmoothed.map((v) => (Number.isNaN(v) || validDx.length === 0 ? 0 : v));
}

function computeSupertrend(
  candles: RawCandle[],
  atr: number[],
  period: number,
  multiplier: number,
): { value: number[]; direction: ("bullish" | "bearish")[] } {
  const value: number[] = [];
  const direction: ("bullish" | "bearish")[] = [];
  let prevUpperBand = 0;
  let prevLowerBand = 0;
  let prevDirection: "bullish" | "bearish" = "bullish";

  for (let i = 0; i < candles.length; i++) {
    const hl2 = (candles[i]!.high + candles[i]!.low) / 2;
    const atrVal = atr[i] ?? 0;
    const basicUpper = hl2 + multiplier * atrVal;
    const basicLower = hl2 - multiplier * atrVal;

    const finalUpper =
      i === 0 || candles[i - 1]!.close > prevUpperBand
        ? basicUpper
        : Math.min(basicUpper, prevUpperBand);
    const finalLower =
      i === 0 || candles[i - 1]!.close < prevLowerBand
        ? basicLower
        : Math.max(basicLower, prevLowerBand);

    let dir: "bullish" | "bearish";
    if (candles[i]!.close > finalUpper) {
      dir = "bullish";
    } else if (candles[i]!.close < finalLower) {
      dir = "bearish";
    } else {
      dir = prevDirection;
    }

    const st = dir === "bullish" ? finalLower : finalUpper;

    value.push(st);
    direction.push(dir);

    prevUpperBand = finalUpper;
    prevLowerBand = finalLower;
    prevDirection = dir;
  }

  return { value, direction };
}

export function computeIndicators(candles: RawCandle[]): Indicators {
  if (candles.length === 0) {
    throw new Error("Cannot compute indicators from empty candle history");
  }

  const closes = candles.map((c) => c.close);
  const lastIndex = candles.length - 1;

  const ema20Series = ema(closes, 20);
  const ema50Series = ema(closes, 50);
  const ema200Series = ema(closes, Math.min(200, closes.length));
  const rsiSeries = computeRsi(closes, 14);
  const atrSeries = computeAtr(candles, 14);
  const adxSeries = computeAdx(candles, 14);

  const ema12 = ema(closes, 12);
  const ema26 = ema(closes, 26);
  const macdLine = closes.map((_, i) => ema12[i]! - ema26[i]!);
  const macdSignalSeries = ema(macdLine, 9);

  const { value: supertrendSeries, direction: supertrendDirSeries } =
    computeSupertrend(candles, atrSeries, 10, 3);

  const donchianPeriod = Math.min(20, candles.length);
  const donchianSlice = candles.slice(-donchianPeriod);
  const donchianUpper = Math.max(...donchianSlice.map((c) => c.high));
  const donchianLower = Math.min(...donchianSlice.map((c) => c.low));

  const vwapPeriod = Math.min(20, candles.length);
  const vwapSlice = candles.slice(-vwapPeriod);
  const vwapNumerator = vwapSlice.reduce(
    (sum, c) => sum + ((c.high + c.low + c.close) / 3) * c.volume,
    0,
  );
  const vwapDenominator = vwapSlice.reduce((sum, c) => sum + c.volume, 0);
  const vwap = vwapDenominator !== 0 ? vwapNumerator / vwapDenominator : closes[lastIndex]!;

  const bollingerMiddle = sma(closes, 20, lastIndex);
  const sd = stddev(closes, 20, lastIndex);

  return {
    asOf: candles[lastIndex]!.date,
    close: closes[lastIndex]!,
    ema20: ema20Series[lastIndex]!,
    ema50: ema50Series[lastIndex]!,
    ema200: ema200Series[lastIndex]!,
    sma20: sma(closes, 20, lastIndex),
    sma50: sma(closes, 50, lastIndex),
    rsi14: rsiSeries[lastIndex]!,
    macd: macdLine[lastIndex]!,
    macdSignal: macdSignalSeries[lastIndex]!,
    macdHistogram: macdLine[lastIndex]! - macdSignalSeries[lastIndex]!,
    adx14: adxSeries[lastIndex]!,
    atr14: atrSeries[lastIndex]!,
    bollingerUpper: bollingerMiddle + 2 * sd,
    bollingerMiddle,
    bollingerLower: bollingerMiddle - 2 * sd,
    vwap,
    supertrend: supertrendSeries[lastIndex]!,
    supertrendDirection: supertrendDirSeries[lastIndex]!,
    donchianUpper,
    donchianLower,
  };
}
