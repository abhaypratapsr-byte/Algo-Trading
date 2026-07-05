import React from "react";
import { AlertTriangle, ShieldCheck, Scale, Database } from "lucide-react";

export default function About() {
  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12 max-w-4xl">
      <div>
        <h1 className="text-3xl font-mono font-bold tracking-tight text-white mb-2">Methodology & Scope</h1>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Understanding the constraints and quantitative logic powering Project Titan.
        </p>
      </div>

      <div className="border border-border bg-card rounded-lg overflow-hidden">
        <div className="p-6 border-b border-border flex items-start gap-4">
          <AlertTriangle className="w-6 h-6 text-primary flex-shrink-0 mt-1" />
          <div>
            <h3 className="text-lg font-bold text-white mb-1">Important Disclaimer</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Project Titan is a research and decision-support tool. It is <strong>not</strong> an automated trading system, and it does <strong>not</strong> provide financial advice. The signals presented are strictly rule-based, derived solely from historical and live price action. Markets are inherently uncertain. Always employ strict risk management and independent validation before executing any trade.
            </p>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8 bg-card/50">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-primary font-mono text-sm uppercase mb-2">
              <ShieldCheck className="w-4 h-4" /> System Constraints
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-4 marker:text-border">
              <li><strong>Long-Only:</strong> This system evaluates conditions strictly for long (BUY) entries. It does not issue short signals.</li>
              <li><strong>Index Only:</strong> Focused entirely on the NIFTY 50 broad market index.</li>
              <li><strong>Spot Pricing:</strong> Computations use spot chart data, not futures premiums or options chains.</li>
            </ul>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-primary font-mono text-sm uppercase mb-2">
              <Database className="w-4 h-4" /> Data Limitations
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-4 marker:text-border">
              <li><strong>Pure Technicals:</strong> The signal relies on price, momentum, and volatility.</li>
              <li><strong>No Fundamental Overlays:</strong> PE ratios, earnings data, or macro-economic releases are not integrated.</li>
              <li><strong>No Sentiment feeds:</strong> News parsing or social sentiment scores are completely excluded.</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <h2 className="text-xl font-mono font-bold tracking-tight text-white border-b border-border pb-2">Signal Generation Logic</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="border border-border p-5 rounded-lg bg-card">
            <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center mb-4">
              <Scale className="w-4 h-4 text-primary" />
            </div>
            <h4 className="font-bold text-white mb-2 text-sm">Multi-Factor Scoring</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Instead of relying on a single indicator crossover, the system scores the market across multiple dimensions: Trend (EMA/SMA), Momentum (RSI/MACD), and Volatility (ATR/Bollinger).
            </p>
          </div>
          
          <div className="border border-border p-5 rounded-lg bg-card">
            <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center mb-4">
              <ShieldCheck className="w-4 h-4 text-primary" />
            </div>
            <h4 className="font-bold text-white mb-2 text-sm">Regime Filtering</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Signals are heavily penalized or suppressed entirely during "high volatility" or "bearish" regimes to protect capital. Buying is restricted to structurally supportive environments.
            </p>
          </div>

          <div className="border border-border p-5 rounded-lg bg-card">
            <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center mb-4">
              <AlertTriangle className="w-4 h-4 text-primary" />
            </div>
            <h4 className="font-bold text-white mb-2 text-sm">Risk Framing</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              When a BUY signal is generated, dynamic targets and stop-losses are calculated using recent volatility (ATR) rather than static percentages, adapting to current market behavior.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
