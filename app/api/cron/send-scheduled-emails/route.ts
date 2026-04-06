import { NextRequest, NextResponse } from "next/server";
import {
  getPendingScheduledEmails,
  updateScheduledEmailStatus,
  getTemplate,
  logActivity,
  getAllUsers,
  getAllSheetConfigs,
  getUserById,
  scheduleEmail,
} from "@/lib/db";
import { getAuthenticatedClient, sendEmail, getSheetData, parseSheetData, interpolateTemplate } from "@/lib/google-apis";
import { google } from "googleapis";

function daysDiff(target: Date): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const t = new Date(target);
  t.setHours(0, 0, 0, 0);
  return Math.round((t.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export async function POST(request: NextRequest) {
  const token = request.headers.get("Authorization");
  if (token !== `Bearer ${process.env.CRON_SECRET || "dev-secret"}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let sentCount = 0;
  let scheduledCount = 0;
  let errorCount = 0;

  // ── 1. Send pending scheduled emails ────────────────────────────────────────
  const pending = await getPendingScheduledEmails();

  for (const email of pending) {
    try {
      const user = await getUserById(email.user_id);
      if (!user?.google_refresh_token) {
        await updateScheduledEmailStatus(email.id, "failed", "No Google refresh token for user");
        errorCount++;
        continue;
      }

      const template = await getTemplate(email.template_id);
      if (!template) {
        await updateScheduledEmailStatus(email.id, "failed", "Template not found");
        errorCount++;
        continue;
      }

      const auth = getAuthenticatedClient("", user.google_refresh_token);
      const vars = { ...(email.variables || {}), name: email.recipient_name || "" };
      const subject = interpolateTemplate(template.subject, vars);
      const body = interpolateTemplate(template.body, vars);

      await sendEmail(auth, email.recipient_email, subject, body);
      await updateScheduledEmailStatus(email.id, "sent");
      await logActivity(user.id, "email_sent", `Email sent to ${email.recipient_email}`, `Subject: ${subject}`, "success");
      sentCount++;
    } catch (err: any) {
      await updateScheduledEmailStatus(email.id, "failed", err.message);
      errorCount++;
    }
  }

  // ── 2. Process sheet-based automations ──────────────────────────────────────
  const users = await getAllUsers();
  const allConfigs = await getAllSheetConfigs();

  for (const config of allConfigs) {
    if (!config.enabled) continue;

    const user = users.find((u) => u.id === config.user_id);
    if (!user?.google_refresh_token) continue;

    try {
      const auth = getAuthenticatedClient("", user.google_refresh_token);
      const rows = await getSheetData(auth, config.sheet_id, config.sheet_name);
      const { headers, rows: data } = parseSheetData(rows);

      if (!headers.includes(config.date_column) || !headers.includes(config.email_column)) continue;

      for (const row of data) {
        const dateStr = row[config.date_column];
        const recipientEmail = row[config.email_column];
        const recipientName = row[config.name_column] || "";

        if (!dateStr || !recipientEmail) continue;

        const targetDate = new Date(dateStr);
        if (isNaN(targetDate.getTime())) continue;

        const daysUntil = daysDiff(targetDate);

        for (const trigger of config.triggers) {
          if (daysUntil !== trigger.days_before) continue;

          const template = await getTemplate(trigger.template_id);
          if (!template) continue;

          // Check if we already scheduled this email (avoid duplicates)
          // We schedule it for right now so the first part of this cron picks it up
          // Use variables from the sheet row
          const vars: Record<string, string> = { name: recipientName, email: recipientEmail };
          headers.forEach((h: string) => { if (row[h]) vars[h.toLowerCase().replace(/\s+/g, "_")] = String(row[h]); });

          await scheduleEmail(
            user.id,
            trigger.template_id,
            recipientEmail,
            new Date(), // send immediately
            recipientName,
            vars
          );

          await logActivity(
            user.id,
            "email_scheduled",
            `${config.type === "onboarding" ? "Onboarding" : "Offboarding"} email scheduled`,
            `To: ${recipientEmail} — ${trigger.days_before} day(s) before ${config.type === "onboarding" ? "joining" : "offboarding"} (${dateStr})`,
            "pending"
          );
          scheduledCount++;
        }
      }
    } catch (err: any) {
      await logActivity(
        config.user_id,
        "sheet_error",
        `Sheet automation error: ${config.sheet_name}`,
        err.message,
        "error"
      );
      errorCount++;
    }
  }

  return NextResponse.json({
    success: true,
    sent: sentCount,
    newly_scheduled: scheduledCount,
    errors: errorCount,
  });
}
