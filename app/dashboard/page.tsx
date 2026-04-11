"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/stat-card";
import { Mail, Sheet, Clock, CheckCircle, Zap, Calendar, Loader2 } from "lucide-react";
import Link from "next/link";
import {
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar,
} from "recharts";

interface Stats {
  totalSent: number;
  activeTemplates: number;
  scheduledPending: number;
  successRate: number;
  activeRules: number;
  connectedSheets: number;
  recentLogs: Array<{ id: string; type: string; title: string; description?: string; status?: string; created_at: string }>;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((r) => r.json())
      .then((data) => { setStats(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const statCards = stats
    ? [
        { label: "Emails Sent", value: stats.totalSent.toString(), icon: Mail, color: "bg-blue-500/10 text-blue-600", trend: "via Gmail API" },
        { label: "Templates", value: stats.activeTemplates.toString(), icon: Zap, color: "bg-indigo-500/10 text-indigo-600", trend: "available" },
        { label: "Pending", value: stats.scheduledPending.toString(), icon: Calendar, color: "bg-purple-500/10 text-purple-600", trend: "scheduled" },
        { label: "Success Rate", value: `${stats.successRate}%`, icon: CheckCircle, color: "bg-green-500/10 text-green-600", trend: "delivery rate" },
      ]
    : [];

  // Build chart from recent logs
  const chartData = stats?.recentLogs.length
    ? [
        { name: "Rules", value: stats.activeRules },
        { name: "Sheets", value: stats.connectedSheets },
        { name: "Sent", value: stats.totalSent },
        { name: "Pending", value: stats.scheduledPending },
      ]
    : [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-4">
        <div className="space-y-1">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-glow">Overview</h1>
          <p className="text-lg text-foreground/40 font-medium tracking-tight">
            Welcome back, <span className="text-foreground">{session?.user?.name || session?.user?.email?.split('@')[0]}</span>.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/dashboard/templates">
            <Button variant="outline" className="h-12 border-white/10">Manage Templates</Button>
          </Link>
          <Link href="/dashboard/inbox">
            <Button className="h-12 px-8 shadow-xl">New Automation</Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="p-6 flex items-center justify-center h-28">
              <Loader2 className="animate-spin text-muted-foreground" size={24} />
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((s, i) => (
            <StatCard key={i} label={s.label} value={s.value} icon={s.icon} color={s.color} trend={s.trend} delay={i * 0.1} />
          ))}
        </div>
      )}

      {/* Charts + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Card className="glass-card p-8 h-full">
            <div className="flex items-center justify-between mb-8">
              <div className="space-y-1">
                <h2 className="text-xl font-bold tracking-tight">Analytics</h2>
                <p className="text-sm text-foreground/40">Performance across all systems</p>
              </div>
              <Badge variant="secondary" className="bg-primary/5 text-primary border-primary/10">Live</Badge>
            </div>
            {stats && chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={chartData}>
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: 'currentColor', opacity: 0.4, fontSize: 12 }} 
                  />
                  <YAxis 
                    hide 
                  />
                  <Tooltip 
                    cursor={{ fill: 'oklch(var(--primary) / 0.05)' }}
                    contentStyle={{ 
                      backgroundColor: 'oklch(var(--card))', 
                      borderRadius: '1rem', 
                      border: '1px solid oklch(var(--border))',
                      backdropFilter: 'blur(20px)',
                      boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
                    }}
                  />
                  <Bar dataKey="value" fill="oklch(var(--primary))" radius={[12, 12, 12, 12]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[320px] flex flex-col items-center justify-center text-muted-foreground gap-4">
                <div className="w-16 h-16 rounded-3xl bg-primary/5 flex items-center justify-center">
                  <Zap size={32} className="text-primary/40" />
                </div>
                <div className="text-center space-y-1">
                  <p className="font-semibold text-foreground">No data available</p>
                  <p className="text-sm max-w-[200px]">Create rules and templates to see your automation growth</p>
                </div>
              </div>
            )}
          </Card>
        </div>

        <div>
          <Card className="glass-card p-8 h-full">
            <h2 className="text-xl font-bold tracking-tight mb-6">Recent Events</h2>
            {stats?.recentLogs.length ? (
              <div className="space-y-4">
                {stats.recentLogs.map((log) => (
                  <div key={log.id} className="flex items-center gap-4 group transition-all">
                    <div className="w-10 h-10 rounded-2xl bg-primary/5 flex items-center justify-center shrink-0 group-hover:bg-primary/10 group-hover:scale-110 transition-all">
                      {log.type.includes("email") || log.type.includes("sent")
                        ? <Mail size={16} className="text-primary" />
                        : log.type.includes("sheet")
                        ? <Sheet size={16} className="text-primary" />
                        : <Clock size={16} className="text-primary" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate group-hover:text-primary transition-colors">{log.title}</p>
                      <p className="text-[10px] uppercase tracking-wider font-bold text-foreground/30">{timeAgo(log.created_at)}</p>
                    </div>
                  </div>
                ))}
                <Link href="/dashboard/logs" className="block text-center text-xs font-bold text-primary pt-4 hover:scale-105 transition-transform">
                  View full history
                </Link>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-muted-foreground text-sm text-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-foreground/5 flex items-center justify-center">
                  <Clock size={24} className="opacity-20" />
                </div>
                <p className="font-medium">All quiet for now</p>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link href="/dashboard/inbox">
          <Card className="glass-card p-8 border-dashed border-primary/20 hover:border-primary/40 hover:scale-105 transition-all cursor-pointer group">
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-3xl bg-primary/10 flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-all shadow-lg shadow-primary/5">
                <Mail size={32} className="text-primary" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-bold tracking-tight">Rules</h3>
                <p className="text-sm text-foreground/40 font-medium leading-tight">
                  {stats ? `${stats.activeRules} active rules` : "Auto-label & draft replies"}
                </p>
              </div>
            </div>
          </Card>
        </Link>

        <Link href="/dashboard/sheets">
          <Card className="glass-card p-8 border-dashed border-primary/20 hover:border-primary/40 hover:scale-105 transition-all cursor-pointer group">
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-3xl bg-primary/10 flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-all shadow-lg shadow-primary/5">
                <Sheet size={32} className="text-primary" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-bold tracking-tight">Sheets</h3>
                <p className="text-sm text-foreground/40 font-medium leading-tight">
                  {stats ? `${stats.connectedSheets} sheets connected` : "Onboarding & offboarding"}
                </p>
              </div>
            </div>
          </Card>
        </Link>

        <Link href="/dashboard/templates">
          <Card className="glass-card p-8 border-dashed border-primary/20 hover:border-primary/40 hover:scale-105 transition-all cursor-pointer group">
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-3xl bg-primary/10 flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-all shadow-lg shadow-primary/5">
                <Zap size={32} className="text-primary" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-bold tracking-tight">Templates</h3>
                <p className="text-sm text-foreground/40 font-medium leading-tight">
                  {stats ? `${stats.activeTemplates} templates ready` : "Reusable email drafts"}
                </p>
              </div>
            </div>
          </Card>
        </Link>
      </div>
    </div>
  );
}
