import { AppHeader } from "./AppHeader";
import { BottomNav } from "./BottomNav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground">
      <AppHeader />
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-6 pb-28">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
