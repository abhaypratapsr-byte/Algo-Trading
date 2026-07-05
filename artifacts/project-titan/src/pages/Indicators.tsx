import React from "react";
import { useGetNiftyIndicators, getGetNiftyIndicatorsQueryKey } from "@workspace/api-client-react";
import { formatNumber } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";

export default function Indicators() {
  const { data: indicators, isLoading } = useGetNiftyIndicators({
    query: { refetchInterval: 60000, queryKey: getGetNiftyIndicatorsQueryKey() },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-mono font-bold tracking-tight text-white mb-6">Technical Indicators</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-40 w-full" />)}
        </div>
      </div>
    );
  }

  if (!indicators) return null;

  const close = indicators.close;

  const renderStatus = (bullish: boolean, neutral: boolean = false) => {
    if (neutral) return <span className="flex items-center gap-1 text-muted-foreground text-xs font-mono bg-secondary px-2 py-1 rounded"><Minus className="w-3 h-3" /> NEUTRAL</span>;
    if (bullish) return <span className="flex items-center gap-1 text-positive text-xs font-mono bg-positive/10 border border-positive/20 px-2 py-1 rounded"><ArrowUp className="w-3 h-3" /> BULLISH</span>;
    return <span className="flex items-center gap-1 text-negative text-xs font-mono bg-negative/10 border border-negative/20 px-2 py-1 rounded"><ArrowDown className="w-3 h-3" /> BEARISH</span>;
  };

  const sections = [
    {
      title: "Trend (Moving Averages)",
      items: [
        { label: "EMA 20", value: indicators.ema20, isBullish: close > indicators.ema20 },
        { label: "EMA 50", value: indicators.ema50, isBullish: close > indicators.ema50 },
        { label: "EMA 200", value: indicators.ema200, isBullish: close > indicators.ema200 },
        { label: "SMA 20", value: indicators.sma20, isBullish: close > indicators.sma20 },
        { label: "SMA 50", value: indicators.sma50, isBullish: close > indicators.sma50 },
      ],
      description: "Price relative to moving averages determines the primary trend direction."
    },
    {
      title: "Momentum",
      items: [
        { 
          label: "RSI (14)", 
          value: indicators.rsi14, 
          customStatus: renderStatus(indicators.rsi14 > 50, indicators.rsi14 > 40 && indicators.rsi14 < 60) 
        },
        { 
          label: "MACD", 
          value: indicators.macd, 
          customStatus: renderStatus(indicators.macdHistogram > 0)
        },
        { 
          label: "MACD Signal", 
          value: indicators.macdSignal, 
          customStatus: null 
        },
      ],
      description: "RSI > 50 and positive MACD histograms indicate underlying momentum strength."
    },
    {
      title: "Volatility & Bands",
      items: [
        { label: "ATR (14)", value: indicators.atr14, customStatus: null },
        { label: "Upper Bollinger", value: indicators.bollingerUpper, customStatus: null },
        { label: "Lower Bollinger", value: indicators.bollingerLower, customStatus: null },
        { label: "Upper Donchian", value: indicators.donchianUpper, customStatus: null },
      ],
      description: "Measures average price movement and statistical extremes to frame expected ranges."
    },
    {
      title: "Volume & Dynamic Support",
      items: [
        { label: "VWAP", value: indicators.vwap, isBullish: close > indicators.vwap },
        { 
          label: "Supertrend", 
          value: indicators.supertrend, 
          customStatus: renderStatus(indicators.supertrendDirection === "bullish") 
        },
        { label: "ADX (14)", value: indicators.adx14, customStatus: renderStatus(indicators.adx14 > 25, indicators.adx14 <= 25) },
      ],
      description: "VWAP shows volume-weighted price. Supertrend trails price action. ADX > 25 indicates a strong trend exists."
    }
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12">
      <div>
        <h1 className="text-3xl font-mono font-bold tracking-tight text-white mb-2">Technical Indicators</h1>
        <p className="text-muted-foreground text-sm max-w-3xl leading-relaxed">
          Comprehensive breakdown of underlying factors powering the composite signal. Last Close: <span className="font-mono text-foreground font-bold">{formatNumber(close)}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {sections.map((section, idx) => (
          <div key={idx} className="border border-border bg-card rounded-lg flex flex-col overflow-hidden">
            <div className="p-4 border-b border-border bg-card/50">
              <h2 className="text-sm font-mono uppercase tracking-wider text-primary">{section.title}</h2>
              <p className="text-xs text-muted-foreground mt-1">{section.description}</p>
            </div>
            <div className="divide-y divide-border">
              {section.items.map((item, i) => (
                <div key={i} className="p-4 flex items-center justify-between hover:bg-secondary/30 transition-colors">
                  <div className="font-mono text-sm text-foreground">{item.label}</div>
                  <div className="flex items-center gap-4">
                    <div className="font-mono font-bold text-base">
                      {formatNumber(item.value, 2)}
                    </div>
                    <div className="w-24 flex justify-end">
                      {item.customStatus !== undefined ? (
                        item.customStatus
                      ) : (
                        item.isBullish !== undefined && renderStatus(item.isBullish)
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
