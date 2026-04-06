import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authConfig } from "@/lib/auth";
import {
  scheduleEmail,
  getTemplate,
  logActivity,
  updateScheduledEmailStatus,
} from "@/lib/db";
import { interpolateTemplate } from "@/lib/google-apis";
import { z } from "zod";

const scheduleSchema = z.object({
  templateId: z.string(),
  recipientEmail: z.string().email(),
  scheduledFor: z.string().datetime(),
  variables: z.record(z.string()).optional(),
});

export async function POST(request: NextRequest) {
  const session = await getServerSession(authConfig);

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { templateId, recipientEmail, scheduledFor, variables } =
      scheduleSchema.parse(body);

    // Verify template belongs to user
    const template = await getTemplate(templateId);
    if (!template || template.user_id !== session.user.id) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    // Schedule the email
    const emailId = await scheduleEmail(
      session.user.id,
      templateId,
      recipientEmail,
      new Date(scheduledFor)
    );

    // Log activity
    const interpolatedSubject = variables
      ? interpolateTemplate(template.subject, variables)
      : template.subject;

    await logActivity(
      session.user.id,
      "email_scheduled",
      `Email scheduled to ${recipientEmail}`,
      `Subject: ${interpolatedSubject}`,
      "pending"
    );

    return NextResponse.json(
      {
        id: emailId,
        status: "pending",
        scheduledFor,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 });
    }

    console.error("Error scheduling email:", error);
    return NextResponse.json(
      { error: "Failed to schedule email" },
      { status: 500 }
    );
  }
}
