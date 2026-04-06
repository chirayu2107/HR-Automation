"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Mail, Zap, Clock, Sheet, CheckCircle, XCircle, RefreshCw, Loader2 } from "lucide-react";

interface Log {
  id: string;
  type: string;
  title: string;
  description?: string;
  status?: string;
  created_at: string;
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

function getIcon(type: string) {
  if (type.includes("email") || type.includes("sent")) return <Mail size={16} className="text-blue-600" />;
  if (type.includes("template")) return <Zap size={16} className="text-indigo-600" />;
  if (type.includes("sheet") || type.includes("sync")) return <Sheet size={16} className="text-emerald-600" />;
  return <Clock size={16} className="text-purple-600" />;
}

function getStatusBadge(status?: string) {
  if (!status) return null;
  if (status === "success") return <Badge variant="secondary" className="text-xs text-green-700 bg-green-100">success</Badge>;
  if (status === "error" || status === "failed") return <Badge variant="destructive" className="text-xs">failed</Badge>;
  if (status === "pending") return <Badge variant="outline" className="text-xs">pending</Badge>;
  return <Badge variant="secondary" className="text-xs">{status}</Badge>;
}

function getStatusIcon(status?: string) {
  if (status === "success") return <CheckCircle size={16} className="text-green-600" />;
  if (status === "error" || status === "failed") return <XCircle size={16} className="text-red-600" />;
  return <Clock size={16} className="text-yellow-600" />;
}

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");

  const fetchLogs = async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    const res = await fetch("/api/logs?limit=100");
    if (res.ok) setLogs(await res.json());
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => { fetchLogs(); }, []);

  const filtered = logs.filter(
    (l) =>
      l.title.toLowerCase().includes(search.toLowerCase()) ||
      (l.description || "").toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-muted-foreground" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Activity Log</h1>
          <p className="text-muted-foreground mt-1">All automation events and actions</p>
        </div>
        <Button variant="outline" onClick={() => fetchLogs(true)} disabled={refreshing}>
          <RefreshCw size={16} className={`mr-2 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Search */}
      <Input
        placeholder="Search activity..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-md"
      />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">Total Events</p>
          <p className="text-2xl font-bold">{logs.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">Successful</p>
          <p className="text-2xl font-bold text-green-600">
            {logs.filter((l) => l.status === "success").length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">Failed</p>
          <p className="text-2xl font-bold text-red-600">
            {logs.filter((l) => l.status === "error" || l.status === "failed").length}
          </p>
        </Card>
      </div>

      {/* Logs */}
      <div className="space-y-3">
        {filtered.map((log) => (
          <Card key={log.id} className="p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-muted rounded-lg mt-0.5 shrink-0">
                {getIcon(log.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <h3 className="font-semibold text-sm">{log.title}</h3>
                  {getStatusBadge(log.status)}
                </div>
                {log.description && (
                  <p className="text-sm text-muted-foreground">{log.description}</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {getStatusIcon(log.status)}
                <p className="text-xs text-muted-foreground whitespace-nowrap">
                  {timeAgo(log.created_at)}
                </p>
              </div>
            </div>
          </Card>
        ))}

        {filtered.length === 0 && (
          <Card className="p-12 text-center">
            <Clock size={48} className="mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              {search ? "No matching logs" : "No activity yet"}
            </h3>
            <p className="text-muted-foreground">
              {search
                ? "Try a different search term"
                : "Activity will appear here once you start using inbox automation and sheet triggers."}
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
