"use client";

import { Card } from "@/components/ui/card";
import { motion } from "framer-motion";
import React from "react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ size: number; className?: string; strokeWidth?: number }>;
  color: string;
  trend?: string;
  delay?: number;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  color,
  trend,
  delay = 0,
}: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <Card className="glass-card p-6 group hover:border-primary/30 transition-all duration-500">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.15em] font-semibold text-foreground/40">{label}</p>
            <p className="text-3xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
              {value}
            </p>
            {trend && (
              <div className="flex items-center gap-1.5 py-1 px-2.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-bold w-fit">
                {trend}
              </div>
            )}
          </div>
          <div className={cn(
            "w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 group-hover:scale-110 group-hover:rotate-3 group-hover:shadow-lg group-hover:shadow-primary/20",
            color
          )}>
            <Icon size={22} strokeWidth={1.5} />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
