import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authConfig } from "@/lib/auth";
import { getTemplate, updateTemplate, deleteTemplate } from "@/lib/db";
import { z } from "zod";

const updateSchema = z.object({
  name: z.string().min(1),
  subject: z.string().min(1),
  body: z.string().min(1),
  variables: z.array(z.string()).optional(),
});

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authConfig);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const template = await getTemplate(id);
  if (!template || template.user_id !== session.user.id)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const body = await request.json();
    const { name, subject, body: templateBody, variables } = updateSchema.parse(body);
    await updateTemplate(id, name, subject, templateBody, variables);
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.errors }, { status: 400 });
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authConfig);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const template = await getTemplate(id);
  if (!template || template.user_id !== session.user.id)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  await deleteTemplate(id);
  return NextResponse.json({ success: true });
}
