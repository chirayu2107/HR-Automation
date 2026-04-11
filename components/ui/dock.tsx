"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Mail,
  Sheet,
  Zap,
  History,
  Settings,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/dashboard/inbox", label: "Inbox", icon: Mail },
  { href: "/dashboard/sheets", label: "Sheets", icon: Sheet },
  { href: "/dashboard/templates", label: "Templates", icon: Zap },
  { href: "/dashboard/logs", label: "Activity", icon: History },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function Dock() {
  const pathname = usePathname();

  return (
    <TooltipProvider delayDuration={0}>
      <div className="nav-dock">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Tooltip key={item.href}>
              <TooltipTrigger asChild>
                <Link
                  href={item.href}
                  className={cn(
                    "dock-item group relative",
                    isActive 
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-110 -translate-y-2" 
                      : "text-foreground/60 hover:text-foreground"
                  )}
                >
                  <Icon size={20} strokeWidth={1.5} />
                  {isActive && (
                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-primary-foreground rounded-full" />
                  )}
                </Link>
              </TooltipTrigger>
              <TooltipContent side="top" className="glass-panel border-white/10 text-xs px-3 py-1.5 rounded-xl mb-2">
                {item.label}
              </TooltipContent>
            </Tooltip>
          );
        })}
        
        <div className="w-px h-6 bg-border mx-2" />
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              href="/dashboard/profile"
              className="dock-item text-foreground/60 hover:text-foreground"
            >
              <User size={20} strokeWidth={1.5} />
            </Link>
          </TooltipTrigger>
          <TooltipContent side="top" className="glass-panel border-white/10 text-xs px-3 py-1.5 rounded-xl mb-2">
            Profile
          </TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}
