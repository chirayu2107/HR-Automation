import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authConfig } from "@/lib/auth";
import { getTemplates, getScheduledEmails, getActivityLogs, getInboxRules, getSheetConfigs } from "@/lib/db";

export async function GET() {
  const session = await getServerSession(authConfig);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = session.user.id;

  const [templates, emails, logs, rules, sheets] = await Promise.all([
    getTemplates(userId),
    getScheduledEmails(userId),
    getActivityLogs(userId, 7),
    getInboxRules(userId),
    getSheetConfigs(userId),
  ]);

  const sent = emails.filter((e) => e.status === "sent").length;
  const pending = emails.filter((e) => e.status === "pending").length;
  const failed = emails.filter((e) => e.status === "failed").length;
  const total = emails.length;
  const successRate = total > 0 ? Math.round((sent / total) * 1000) / 10 : 100;

  return NextResponse.json({
    totalSent: sent,
    activeTemplates: templates.length,
    scheduledPending: pending,
    successRate,
    activeRules: rules.filter((r) => r.enabled).length,
    connectedSheets: sheets.filter((s) => s.enabled).length,
    recentLogs: logs.slice(0, 5),
  });
}
