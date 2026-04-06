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
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Welcome back, {session?.user?.name || session?.user?.email}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/templates">
            <Button variant="outline">View Templates</Button>
          </Link>
          <Link href="/dashboard/inbox">
            <Button>New Automation</Button>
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
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">Automation Overview</h2>
              <Badge variant="secondary">Live</Badge>
            </div>
            {stats && chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[280px] flex flex-col items-center justify-center text-muted-foreground gap-3">
                <Zap size={40} />
                <p className="text-sm">No activity yet — create templates and rules to get started</p>
                <Link href="/dashboard/templates">
                  <Button size="sm">Create First Template</Button>
                </Link>
              </div>
            )}
          </Card>
        </div>

        <div>
          <Card className="p-6 h-full">
            <h2 className="text-lg font-semibold mb-4">Recent Activity</h2>
            {stats?.recentLogs.length ? (
              <div className="space-y-3">
                {stats.recentLogs.map((log) => (
                  <div key={log.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/50">
                    <div className="p-1.5 bg-primary/10 rounded-lg mt-0.5 shrink-0">
                      {log.type.includes("email") || log.type.includes("sent")
                        ? <Mail size={14} className="text-primary" />
                        : log.type.includes("sheet")
                        ? <Sheet size={14} className="text-primary" />
                        : <Clock size={14} className="text-primary" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{log.title}</p>
                      <p className="text-xs text-muted-foreground">{timeAgo(log.created_at)}</p>
                    </div>
                    {log.status === "success" && <CheckCircle size={14} className="text-green-600 mt-1 shrink-0" />}
                  </div>
                ))}
                <Link href="/dashboard/logs" className="block text-center text-xs text-primary hover:underline pt-2">
                  View all activity →
                </Link>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-48 text-muted-foreground text-sm text-center gap-2">
                <Clock size={32} />
                <p>No activity yet</p>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/dashboard/inbox">
          <Card className="p-6 border-dashed border-primary/30 hover:border-primary/60 hover:shadow-md transition-all cursor-pointer">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/10 rounded-lg">
                <Mail size={24} className="text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Inbox Rules</h3>
                <p className="text-sm text-muted-foreground">
                  {stats ? `${stats.activeRules} active rule${stats.activeRules !== 1 ? "s" : ""}` : "Auto-label & draft replies"}
                </p>
              </div>
            </div>
          </Card>
        </Link>

        <Link href="/dashboard/sheets">
          <Card className="p-6 border-dashed border-primary/30 hover:border-primary/60 hover:shadow-md transition-all cursor-pointer">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/10 rounded-lg">
                <Sheet size={24} className="text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Sheet Automations</h3>
                <p className="text-sm text-muted-foreground">
                  {stats ? `${stats.connectedSheets} sheet${stats.connectedSheets !== 1 ? "s" : ""} connected` : "Onboarding & offboarding"}
                </p>
              </div>
            </div>
          </Card>
        </Link>

        <Link href="/dashboard/templates">
          <Card className="p-6 border-dashed border-primary/30 hover:border-primary/60 hover:shadow-md transition-all cursor-pointer">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/10 rounded-lg">
                <Zap size={24} className="text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Email Templates</h3>
                <p className="text-sm text-muted-foreground">
                  {stats ? `${stats.activeTemplates} template${stats.activeTemplates !== 1 ? "s" : ""}` : "Reusable email drafts"}
                </p>
              </div>
            </div>
          </Card>
        </Link>
      </div>
    </div>
  );
}
