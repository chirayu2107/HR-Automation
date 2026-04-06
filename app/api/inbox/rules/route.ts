import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authConfig } from "@/lib/auth";
import { getInboxRules, createInboxRule } from "@/lib/db";
import { z } from "zod";

const ruleSchema = z.object({
  name: z.string().min(1),
  type: z.enum(["sender_label", "keyword_draft"]),
  condition: z.string().min(1),
  label_name: z.string().optional(),
  template_id: z.string().optional(),
  enabled: z.boolean().default(true),
});

export async function GET() {
  const session = await getServerSession(authConfig);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rules = await getInboxRules(session.user.id);
  return NextResponse.json(rules);
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authConfig);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const data = ruleSchema.parse(body);
    const rule = await createInboxRule(session.user.id, data);
    return NextResponse.json(rule, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.errors }, { status: 400 });
    return NextResponse.json({ error: "Failed to create rule" }, { status: 500 });
  }
}
