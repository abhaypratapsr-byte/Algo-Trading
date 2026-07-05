import React from "react";
import {
  useGetNiftyBreadth,
  useGetNiftyConstituents,
  getGetNiftyBreadthQueryKey,
  getGetNiftyConstituentsQueryKey,
} from "@workspace/api-client-react";
import { formatPercent, formatNumber, cnPositive } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";

export default function Breadth() {
  const { data: breadth, isLoading: breadthLoading } = useGetNiftyBreadth({
    query: { refetchInterval: 60000, queryKey: getGetNiftyBreadthQueryKey() },
  });
  const { data: constituentsRes, isLoading: constituentsLoading } = useGetNiftyConstituents({
    query: { refetchInterval: 60000, queryKey: getGetNiftyConstituentsQueryKey() },
  });

  const renderBreadthBar = () => {
    if (!breadth) return null;
    const total = breadth.totalTracked;
    const advPct = (breadth.advancing / total) * 100;
    const decPct = (breadth.declining / total) * 100;
    const uncPct = (breadth.unchanged / total) * 100;

    return (
      <div className="w-full flex h-4 rounded-full overflow-hidden mt-4">
        <div style={{ width: `${advPct}%` }} className="bg-positive transition-all duration-500" />
        <div style={{ width: `${uncPct}%` }} className="bg-muted transition-all duration-500" />
        <div style={{ width: `${decPct}%` }} className="bg-negative transition-all duration-500" />
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12">
      <div>
        <h1 className="text-3xl font-mono font-bold tracking-tight text-white mb-2">Market Breadth</h1>
        <p className="text-muted-foreground text-sm max-w-3xl leading-relaxed">
          Internal health of the index tracking underlying constituent performance across sectors.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Advance / Decline Overview */}
        <div className="lg:col-span-2 border border-border bg-card rounded-lg flex flex-col p-6">
          <h2 className="text-sm font-mono uppercase tracking-wider text-muted-foreground mb-6">Advance / Decline Snapshot</h2>
          
          {breadthLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-4 w-full" />
            </div>
          ) : breadth ? (
            <div>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-3xl font-mono font-bold text-positive">{breadth.advancing}</div>
                  <div className="text-xs font-mono text-muted-foreground mt-1 uppercase">Advancing</div>
                </div>
                <div>
                  <div className="text-3xl font-mono font-bold text-muted-foreground">{breadth.unchanged}</div>
                  <div className="text-xs font-mono text-muted-foreground mt-1 uppercase">Unchanged</div>
                </div>
                <div>
                  <div className="text-3xl font-mono font-bold text-negative">{breadth.declining}</div>
                  <div className="text-xs font-mono text-muted-foreground mt-1 uppercase">Declining</div>
                </div>
              </div>
              {renderBreadthBar()}
              <div className="mt-6 flex items-center justify-between text-sm font-mono">
                <span className="text-muted-foreground">BREADTH PERCENT:</span>
                <span className={`font-bold ${cnPositive(breadth.breadthPercent)}`}>{formatPercent(breadth.breadthPercent)}</span>
              </div>
            </div>
          ) : null}
        </div>

        {/* Sector Summary */}
        <div className="border border-border bg-card rounded-lg flex flex-col p-6">
          <h2 className="text-sm font-mono uppercase tracking-wider text-muted-foreground mb-4">Sector Performance</h2>
          <div className="space-y-4 flex-1 overflow-y-auto">
            {breadthLoading ? (
              [1,2,3,4].map(i => <Skeleton key={i} className="h-8 w-full" />)
            ) : breadth ? (
              breadth.sectorSummary.map((sector, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <span className="text-sm text-foreground truncate pr-4">{sector.sector}</span>
                  <span className={`text-sm font-mono font-bold whitespace-nowrap ${cnPositive(sector.avgChangePercent)}`}>
                    {formatPercent(sector.avgChangePercent)}
                  </span>
                </div>
              ))
            ) : null}
          </div>
        </div>
      </div>

      {/* Constituents Table */}
      <div className="border border-border bg-card rounded-lg overflow-hidden flex flex-col">
        <div className="p-4 border-b border-border bg-card/50">
          <h2 className="text-sm font-mono uppercase tracking-wider text-muted-foreground">Tracked Constituents</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs font-mono uppercase text-muted-foreground bg-secondary/30 border-b border-border">
              <tr>
                <th className="px-4 py-3 font-medium">Symbol</th>
                <th className="px-4 py-3 font-medium">Company</th>
                <th className="px-4 py-3 font-medium">Sector</th>
                <th className="px-4 py-3 font-medium text-right">Price</th>
                <th className="px-4 py-3 font-medium text-right">Change %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {constituentsLoading ? (
                [1,2,3,4,5].map(i => (
                  <tr key={i}>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-32" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-24" /></td>
                    <td className="px-4 py-3 flex justify-end"><Skeleton className="h-4 w-16" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-12 ml-auto" /></td>
                  </tr>
                ))
              ) : constituentsRes?.constituents.map((c) => (
                <tr key={c.symbol} className="hover:bg-secondary/20 transition-colors">
                  <td className="px-4 py-3 font-mono font-bold text-primary">{c.symbol}</td>
                  <td className="px-4 py-3 text-muted-foreground truncate max-w-[200px]">{c.name}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground uppercase">{c.sector}</td>
                  <td className="px-4 py-3 font-mono text-right">{formatNumber(c.price)}</td>
                  <td className={`px-4 py-3 font-mono font-bold text-right ${cnPositive(c.changePercent)}`}>
                    {formatPercent(c.changePercent)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
