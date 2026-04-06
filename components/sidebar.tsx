"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  BarChart3,
  Mail,
  Sheet,
  Settings,
  LogOut,
  Menu,
  X,
  Zap,
  History,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/dashboard/inbox", label: "Inbox Automation", icon: Mail },
  { href: "/dashboard/sheets", label: "Sheets Data", icon: Sheet },
  { href: "/dashboard/templates", label: "Templates", icon: Zap },
  { href: "/dashboard/logs", label: "Activity Log", icon: History },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await signOut({ redirect: false });
    router.push("/login");
  };

  return (
    <>
      {/* Mobile hamburger */}
      <div className="fixed top-0 left-0 right-0 h-16 bg-sidebar border-b border-sidebar-border z-40 flex items-center gap-2 px-4 md:hidden">
        <button
          onClick={() => setOpen(!open)}
          className="p-2 hover:bg-sidebar-accent rounded-lg transition-colors"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        <div className="flex-1">
          <h1 className="font-bold text-sm">HR Automation</h1>
        </div>
        <div className="text-sm text-sidebar-foreground/60">{session?.user?.email}</div>
      </div>

      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-16 left-0 bottom-0 w-64 bg-sidebar border-r border-sidebar-border flex flex-col transition-transform duration-300 md:top-0 md:translate-x-0 z-40",
          open ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        {/* Logo section - desktop only */}
        <div className="hidden md:flex items-center justify-between p-6 border-b border-sidebar-border">
          <div>
            <h1 className="font-bold text-lg">HR Auto</h1>
            <p className="text-xs text-sidebar-foreground/60">Automation Suite</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors duration-200",
                  isActive
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                )}
              >
                <Icon size={20} />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer section */}
        <div className="border-t border-sidebar-border p-4 space-y-3">
          <div className="px-4 py-2 rounded-lg bg-sidebar-accent/30">
            <p className="text-xs text-sidebar-foreground/60">Logged in as</p>
            <p className="text-sm font-medium truncate">{session?.user?.email}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start gap-2"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            Logout
          </Button>
        </div>
      </aside>
    </>
  );
}
