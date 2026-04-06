import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authConfig } from "@/lib/auth";
import { getUserById } from "@/lib/db";
import { promises as fs } from "fs";
import path from "path";
import bcrypt from "bcryptjs";

const usersFile = path.join(process.cwd(), ".data", "users.json");

export async function POST(request: NextRequest) {
  const session = await getServerSession(authConfig);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { currentPassword, newPassword } = await request.json();
  if (!newPassword || newPassword.length < 6)
    return NextResponse.json({ error: "New password must be at least 6 characters" }, { status: 400 });

  const user = await getUserById(session.user.id);
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  // Google OAuth users may not have a password — allow setting one
  if (user.password_hash) {
    if (!currentPassword) return NextResponse.json({ error: "Current password required" }, { status: 400 });
    if (!bcrypt.compareSync(currentPassword, user.password_hash))
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
  }

  const data = JSON.parse(await fs.readFile(usersFile, "utf-8"));
  const idx = data.findIndex((u: any) => u.id === session.user.id);
  if (idx !== -1) {
    data[idx].password_hash = bcrypt.hashSync(newPassword, 10);
    await fs.writeFile(usersFile, JSON.stringify(data, null, 2));
  }

  return NextResponse.json({ success: true });
}
