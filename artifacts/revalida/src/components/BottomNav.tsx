import { Home, TrendingUp, Newspaper, User } from "lucide-react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const [location] = useLocation();

  const tabs = [
    { name: "Início", path: "/inicio", icon: Home },
    { name: "Progresso", path: "/progresso", icon: TrendingUp },
    { name: "Notícias", path: "/noticias", icon: Newspaper },
    { name: "Perfil", path: "/perfil", icon: User },
  ];

  return (
    <nav className="fixed bottom-0 z-40 w-full backdrop-blur-xl bg-background/80 border-t border-border shadow-[0_-4px_24px_-6px_rgba(0,0,0,0.05)]">
      <div className="flex items-center justify-around h-[68px] max-w-3xl mx-auto px-2">
        {tabs.map((tab) => {
          const isActive = location === tab.path;
          const Icon = tab.icon;
          return (
            <Link key={tab.path} href={tab.path} className="flex-1">
              <div className="relative flex flex-col items-center justify-center h-full gap-1 cursor-pointer select-none group">
                {isActive && (
                  <div className="absolute top-0 w-8 h-[3px] rounded-b-md gradient-primary glow-primary" />
                )}
                
                <Icon 
                  className={cn(
                    "h-6 w-6 transition-all duration-300", 
                    isActive 
                      ? "text-primary scale-110 drop-shadow-[0_0_8px_rgba(6,182,212,0.4)]" 
                      : "text-muted-foreground group-hover:text-foreground"
                  )} 
                  strokeWidth={isActive ? 2 : 1.5}
                />
                
                <span 
                  className={cn(
                    "text-[10px] font-medium transition-colors", 
                    isActive ? "text-gradient-primary font-bold" : "text-muted-foreground group-hover:text-foreground"
                  )}
                >
                  {tab.name}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
