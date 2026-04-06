import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authConfig } from "@/lib/auth";
import { getInboxRules, getTemplate, logActivity, incrementRuleMatches } from "@/lib/db";
import { getAuthenticatedClient } from "@/lib/google-apis";
import { google } from "googleapis";

export async function POST() {
  const session = await getServerSession(authConfig);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const accessToken = (session as any).accessToken as string | undefined;
  if (!accessToken) {
    return NextResponse.json(
      { error: "No Google access token. Please sign out and sign in again with Google." },
      { status: 403 }
    );
  }

  const auth = getAuthenticatedClient(accessToken, (session as any).refreshToken);
  const gmail = google.gmail({ version: "v1", auth });

  const rules = await getInboxRules(session.user.id);
  const enabledRules = rules.filter((r) => r.enabled);

  if (enabledRules.length === 0) {
    return NextResponse.json({ message: "No active rules", processed: 0 });
  }

  let processed = 0;
  const errors: string[] = [];

  // Fetch messages from the last 24 hours
  const since = Math.floor((Date.now() - 24 * 60 * 60 * 1000) / 1000);
  const listRes = await gmail.users.messages.list({
    userId: "me",
    q: `after:${since}`,
    maxResults: 100,
  }).catch(() => null);

  const messageIds = listRes?.data.messages?.map((m) => m.id!) ?? [];

  for (const msgId of messageIds) {
    const msg = await gmail.users.messages.get({
      userId: "me",
      id: msgId,
      format: "metadata",
      metadataHeaders: ["From", "Subject"],
    }).catch(() => null);

    if (!msg?.data) continue;

    const headers = msg.data.payload?.headers ?? [];
    const from = headers.find((h) => h.name === "From")?.value ?? "";
    const subject = headers.find((h) => h.name === "Subject")?.value ?? "";
    const snippet = msg.data.snippet ?? "";

    for (const rule of enabledRules) {
      try {
        if (rule.type === "sender_label" && rule.label_name) {
          // Check if sender email matches
          if (!from.toLowerCase().includes(rule.condition.toLowerCase())) continue;

          // Get or create the label
          const labelsRes = await gmail.users.labels.list({ userId: "me" });
          let labelId = labelsRes.data.labels?.find(
            (l) => l.name === rule.label_name
          )?.id;

          if (!labelId) {
            const newLabel = await gmail.users.labels.create({
              userId: "me",
              requestBody: {
                name: rule.label_name,
                labelListVisibility: "labelShow",
                messageListVisibility: "show",
              },
            });
            labelId = newLabel.data.id!;
          }

          await gmail.users.messages.modify({
            userId: "me",
            id: msgId,
            requestBody: { addLabelIds: [labelId] },
          });

          await incrementRuleMatches(rule.id);
          processed++;

        } else if (rule.type === "keyword_draft" && rule.template_id) {
          // Check subject or body snippet for keyword
          const keyword = rule.condition.toLowerCase();
          if (
            !subject.toLowerCase().includes(keyword) &&
            !snippet.toLowerCase().includes(keyword)
          ) continue;

          // Get full message to extract reply-to info
          const fullMsg = await gmail.users.messages.get({
            userId: "me",
            id: msgId,
            format: "metadata",
            metadataHeaders: ["From", "Subject", "Message-ID", "To"],
          });
          const fullHeaders = fullMsg.data.payload?.headers ?? [];
          const replyTo = fullHeaders.find((h) => h.name === "From")?.value ?? "";
          const originalSubject = fullHeaders.find((h) => h.name === "Subject")?.value ?? "";
          const messageId = fullHeaders.find((h) => h.name === "Message-ID")?.value ?? "";

          const template = await getTemplate(rule.template_id);
          if (!template) continue;

          // Build the draft reply
          const replySubject = originalSubject.startsWith("Re:")
            ? originalSubject
            : `Re: ${originalSubject}`;

          const draftMessage = [
            `From: me`,
            `To: ${replyTo}`,
            `Subject: ${replySubject}`,
            `In-Reply-To: ${messageId}`,
            `References: ${messageId}`,
            "MIME-Version: 1.0",
            'Content-Type: text/html; charset="utf-8"',
            "",
            template.body,
          ].join("\n");

          const encoded = Buffer.from(draftMessage)
            .toString("base64")
            .replace(/\+/g, "-")
            .replace(/\//g, "_")
            .replace(/=+$/, "");

          await gmail.users.drafts.create({
            userId: "me",
            requestBody: {
              message: { raw: encoded, threadId: msg.data.threadId ?? undefined },
            },
          });

          await incrementRuleMatches(rule.id);
          processed++;
        }
      } catch (err: any) {
        errors.push(`Rule "${rule.name}": ${err.message}`);
      }
    }
  }

  await logActivity(
    session.user.id,
    "inbox_processed",
    `Inbox processed — ${processed} action(s) taken`,
    errors.length ? `Errors: ${errors.join("; ")}` : undefined,
    processed > 0 ? "success" : "info"
  );

  return NextResponse.json({ processed, errors });
}
