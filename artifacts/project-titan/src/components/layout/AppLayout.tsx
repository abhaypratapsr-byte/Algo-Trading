import { Link, useLocation } from "wouter";
import { Activity, BarChart2, Info, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Terminal", icon: LayoutDashboard },
    { href: "/indicators", label: "Indicators", icon: Activity },
    { href: "/breadth", label: "Breadth", icon: BarChart2 },
    { href: "/about", label: "Methodology", icon: Info },
  ];

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden text-foreground selection:bg-primary selection:text-black">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card flex flex-col hidden md:flex z-10">
        <div className="h-16 flex items-center px-6 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-primary rounded-sm shadow-[0_0_10px_rgba(245,158,11,0.5)]" />
            <span className="font-mono font-bold text-xl tracking-wider text-primary">TITAN</span>
          </div>
        </div>
        
        <div className="flex-1 py-6 px-4 space-y-1 overflow-y-auto">
          <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-4 px-2">
            Workspace
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            
            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer group font-medium text-sm",
                    isActive 
                      ? "bg-secondary text-primary" 
                      : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                  )}
                >
                  <Icon className={cn("w-4 h-4", isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                  {item.label}
                </div>
              </Link>
            );
          })}
        </div>
        
        <div className="p-4 border-t border-border bg-card/50">
          <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
            <span>SYS.STATUS</span>
            <span className="flex items-center gap-1.5 text-positive">
              <span className="w-1.5 h-1.5 rounded-full bg-positive animate-pulse" />
              ONLINE
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        <div className="md:hidden h-14 border-b border-border flex items-center justify-between px-4 bg-card">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-primary rounded-sm" />
            <span className="font-mono font-bold text-lg text-primary">TITAN</span>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto h-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
