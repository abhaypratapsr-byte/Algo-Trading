import React from "react";
import { 
  useGetNiftyQuote, 
  useGetNiftyHistory, 
  useGetNiftySignal, 
  useGetNiftyRegime,
  getGetNiftyQuoteQueryKey,
  getGetNiftySignalQueryKey,
  getGetNiftyRegimeQueryKey,
} from "@workspace/api-client-react";
import { formatCurrency, formatNumber, formatPercent, cnPositive } from "@/lib/format";
import { AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { format } from "date-fns";
import { Activity, AlertTriangle, CheckCircle2, TrendingDown, TrendingUp, XCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: quote, isLoading: quoteLoading } = useGetNiftyQuote({
    query: { refetchInterval: 60000, queryKey: getGetNiftyQuoteQueryKey() },
  });
  const { data: history, isLoading: historyLoading } = useGetNiftyHistory({ range: "6mo" });
  const { data: signal, isLoading: signalLoading } = useGetNiftySignal({
    query: { refetchInterval: 60000, queryKey: getGetNiftySignalQueryKey() },
  });
  const { data: regime, isLoading: regimeLoading } = useGetNiftyRegime({
    query: { refetchInterval: 60000, queryKey: getGetNiftyRegimeQueryKey() },
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header Quote */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-3xl md:text-4xl font-mono font-bold tracking-tight text-white mb-1">
            NIFTY 50
          </h1>
          <div className="text-sm font-mono text-muted-foreground flex items-center gap-2">
            <span>INDEX</span>
            <span className="w-1 h-1 rounded-full bg-border" />
            {quoteLoading ? (
              <Skeleton className="h-4 w-32" />
            ) : (
              <span>AS OF {new Date(quote?.asOf || "").toLocaleTimeString()}</span>
            )}
          </div>
        </div>
        
        {quoteLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
        ) : quote ? (
          <div className="text-right">
            <div className="flex items-center md:justify-end gap-3">
              <span className="text-4xl md:text-5xl font-mono font-bold tracking-tighter">
                {formatNumber(quote.price)}
              </span>
              <div className={`flex flex-col text-sm font-mono font-bold ${cnPositive(quote.change)}`}>
                <span className="flex items-center gap-1">
                  {quote.change > 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  {formatNumber(Math.abs(quote.change))}
                </span>
                <span>{formatPercent(quote.changePercent)}</span>
              </div>
            </div>
            <div className="text-xs font-mono text-muted-foreground mt-1 flex items-center md:justify-end gap-3">
              <span>H: {formatNumber(quote.dayHigh)}</span>
              <span>L: {formatNumber(quote.dayLow)}</span>
              <span>VOL: {formatNumber(quote.volume, 0)}</span>
            </div>
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart Area */}
        <div className="lg:col-span-2 border border-border bg-card rounded-lg flex flex-col">
          <div className="p-4 border-b border-border flex justify-between items-center bg-card/50">
            <h2 className="text-sm font-mono uppercase tracking-wider text-muted-foreground">Price Action (6M)</h2>
          </div>
          <div className="flex-1 p-4 min-h-[350px]">
            {historyLoading ? (
              <Skeleton className="w-full h-full" />
            ) : history ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={history.candles} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorClose" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(val) => format(new Date(val), "MMM d")}
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={30}
                    fontFamily="var(--app-font-mono)"
                  />
                  <YAxis 
                    domain={['auto', 'auto']}
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => formatNumber(val, 0)}
                    fontFamily="var(--app-font-mono)"
                  />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))', fontFamily: 'var(--app-font-mono)', fontSize: '12px' }}
                    itemStyle={{ color: 'hsl(var(--primary))' }}
                    labelFormatter={(val) => format(new Date(val), "MMM d, yyyy")}
                    formatter={(val: number) => [formatNumber(val), "Close"]}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="close" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#colorClose)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground font-mono">No data available</div>
            )}
          </div>
        </div>

        {/* Signal Card */}
        <div className="border border-border bg-card rounded-lg flex flex-col relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />
          <div className="p-4 border-b border-border bg-card/50">
            <h2 className="text-sm font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" /> 
              Composite Signal
            </h2>
          </div>
          
          <div className="flex-1 p-6 flex flex-col justify-center items-center text-center gap-6">
            {signalLoading ? (
              <div className="space-y-4 w-full flex flex-col items-center">
                <Skeleton className="h-16 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-20 w-full mt-4" />
              </div>
            ) : signal ? (
              <>
                <div className="space-y-2">
                  <div className={`text-5xl font-black tracking-tighter ${signal.decision === 'BUY' ? 'text-positive drop-shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'text-muted-foreground'}`}>
                    {signal.decision === 'BUY' ? 'BUY' : 'NO TRADE'}
                  </div>
                  <div className="font-mono text-sm text-muted-foreground">
                    CONFIDENCE: <span className="text-foreground">{formatPercent(signal.confidence)}</span>
                  </div>
                  <div className="font-mono text-xs text-muted-foreground">
                    SCORE: {signal.score} / {signal.maxScore}
                  </div>
                </div>

                <div className="bg-secondary/50 border border-border rounded p-4 w-full text-left text-sm leading-relaxed text-foreground">
                  {signal.reasoning}
                </div>

                {signal.decision === 'BUY' && (
                  <div className="grid grid-cols-2 gap-4 w-full mt-2">
                    <div className="border border-border rounded p-3 bg-card text-center">
                      <div className="text-[10px] font-mono text-muted-foreground mb-1">TARGET</div>
                      <div className="font-mono font-bold text-positive">{formatNumber(signal.suggestedTarget)}</div>
                    </div>
                    <div className="border border-border rounded p-3 bg-card text-center">
                      <div className="text-[10px] font-mono text-muted-foreground mb-1">STOP LOSS</div>
                      <div className="font-mono font-bold text-negative">{formatNumber(signal.suggestedStopLoss)}</div>
                    </div>
                  </div>
                )}
              </>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Regime Classification */}
        <div className="border border-border bg-card rounded-lg flex flex-col">
          <div className="p-4 border-b border-border bg-card/50">
            <h2 className="text-sm font-mono uppercase tracking-wider text-muted-foreground">Market Regime</h2>
          </div>
          <div className="p-6">
            {regimeLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </div>
            ) : regime ? (
              <div className="space-y-6">
                <div>
                  <div className="text-2xl font-bold capitalize text-primary mb-2">
                    {regime.regime.replace("_", " ")}
                  </div>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {regime.description}
                  </p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-secondary/50 rounded border border-border p-4">
                    <div className="text-xs font-mono text-muted-foreground mb-2 uppercase">Trend Strength</div>
                    <div className="text-xl font-mono">{formatNumber(regime.trendStrength)}</div>
                    <div className="w-full bg-border h-1.5 mt-3 rounded-full overflow-hidden">
                      <div className="bg-primary h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, regime.trendStrength))}%` }} />
                    </div>
                  </div>
                  <div className="bg-secondary/50 rounded border border-border p-4">
                    <div className="text-xs font-mono text-muted-foreground mb-2 uppercase">Volatility (Ann)</div>
                    <div className="text-xl font-mono">{formatPercent(regime.volatilityAnnualized)}</div>
                    <div className="w-full bg-border h-1.5 mt-3 rounded-full overflow-hidden">
                      <div className="bg-destructive h-full rounded-full" style={{ width: `${Math.min(100, (regime.volatilityAnnualized / 40) * 100)}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Signal Factors */}
        <div className="border border-border bg-card rounded-lg flex flex-col">
          <div className="p-4 border-b border-border bg-card/50 flex justify-between items-center">
            <h2 className="text-sm font-mono uppercase tracking-wider text-muted-foreground">Signal Factors</h2>
            <span className="text-[10px] font-mono bg-secondary px-2 py-1 rounded text-muted-foreground">TRANSPARENCY</span>
          </div>
          <div className="p-0 overflow-y-auto max-h-[300px]">
            {signalLoading ? (
              <div className="p-4 space-y-4">
                {[1, 2, 3, 4].map(i => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : signal ? (
              <div className="divide-y divide-border">
                {signal.factors.map((factor, idx) => (
                  <div key={idx} className="p-4 hover:bg-secondary/20 transition-colors flex items-start gap-4">
                    <div className="mt-0.5">
                      {factor.passed ? (
                        <CheckCircle2 className="w-5 h-5 text-positive" />
                      ) : (
                        <XCircle className="w-5 h-5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <div className="font-medium text-sm text-foreground">{factor.name}</div>
                        <div className="text-[10px] font-mono text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">
                          WT: {factor.weight}
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground font-mono">
                        {factor.detail}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
