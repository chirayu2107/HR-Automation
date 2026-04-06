import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authConfig } from "@/lib/auth";
import { getSheetConfigs, createSheetConfig } from "@/lib/db";
import { z } from "zod";

const triggerSchema = z.object({
  days_before: z.number().int().positive(),
  template_id: z.string().min(1),
});

const configSchema = z.object({
  sheet_id: z.string().min(1),
  sheet_name: z.string().min(1),
  type: z.enum(["onboarding", "offboarding"]),
  email_column: z.string().min(1),
  name_column: z.string().min(1),
  date_column: z.string().min(1),
  triggers: z.array(triggerSchema).min(1),
  enabled: z.boolean().default(true),
});

export async function GET() {
  const session = await getServerSession(authConfig);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const configs = await getSheetConfigs(session.user.id);
  return NextResponse.json(configs);
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authConfig);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const data = configSchema.parse(body);
    const config = await createSheetConfig(session.user.id, data);
    return NextResponse.json(config, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.errors }, { status: 400 });
    return NextResponse.json({ error: "Failed to save config" }, { status: 500 });
  }
}
