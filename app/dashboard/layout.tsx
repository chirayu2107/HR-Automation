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
      <header className="fixed top-0 left-0 right-0 h-20 px-8 flex items-center justify-between z-40">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
            <span className="font-bold text-primary-foreground italic text-xl">H</span>
          </div>
          <div>
            <h1 className="font-bold tracking-tight text-lg leading-tight">HR Auto</h1>
            <p className="text-[10px] uppercase tracking-[0.2em] font-medium text-foreground/40">Automation Suite</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-3 px-4 py-2 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-sm font-medium text-foreground/70">{session?.user?.email}</span>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            className="rounded-2xl hover:bg-destructive/10 hover:text-destructive"
            onClick={() => signOut()}
          >
            <LogOut size={20} strokeWidth={1.5} />
          </Button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="pt-24 pb-32 max-w-7xl mx-auto px-6 md:px-12 transition-all duration-500">
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
          {children}
        </div>
      </main>

      {/* Floating Dock */}
      <Dock />
    </div>
  );
}
