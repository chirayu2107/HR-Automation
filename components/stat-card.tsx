"use client";

import { Card } from "@/components/ui/card";
import { motion } from "framer-motion";
import React from "react";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ size: number; className?: string }>;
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
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: "easeOut" }}
      whileHover={{ y: -4, boxShadow: "0 8px 16px rgba(0,0,0,0.1)" }}
    >
      <Card className="p-6 relative overflow-hidden group">
        {/* Background gradient animation */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        <div className="relative z-10 flex items-start justify-between">
          <div>
            <p className="text-sm text-muted-foreground mb-1">{label}</p>
            <p className="text-2xl md:text-3xl font-bold">{value}</p>
            {trend && <p className="text-xs text-green-600 mt-2 font-medium">{trend}</p>}
          </div>
          <div className={`p-3 rounded-lg ${color} group-hover:scale-110 transition-transform`}>
            <Icon size={20} />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
