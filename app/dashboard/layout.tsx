"use client";

import { Dock } from "@/components/ui/dock";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { useEffect } from "react";
import { Loader2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOut } from "next-auth/react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === "unauthenticated") {
      redirect("/login");
    }
  }, [status]);

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <div className="min-h-screen selection:bg-primary/30">
      {/* Premium Top Bar */}
      <header className="fixed top-0 left-0 right-0 h-16 px-8 flex items-center justify-between z-50 bg-background/40 backdrop-blur-3xl border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
            <span className="font-bold text-primary-foreground italic text-lg">H</span>
          </div>
          <div className="hidden sm:block">
            <h1 className="font-bold tracking-tight text-base leading-tight">HR Auto</h1>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 px-4 py-1.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-foreground/50">{session?.user?.email}</span>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            className="w-9 h-9 rounded-xl hover:bg-destructive/10 hover:text-destructive transition-colors"
            onClick={() => signOut()}
          >
            <LogOut size={18} strokeWidth={2} />
          </Button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="pt-32 pb-40 max-w-7xl mx-auto px-6 md:px-12 transition-all duration-500">
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
          {children}
        </div>
      </main>

      {/* Floating Dock */}
      <Dock />
    </div>
  );
}
