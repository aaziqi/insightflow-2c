import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession, ensureSeedUsers, jsonError } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    await ensureSeedUsers();

    const body = (await req.json().catch(() => null)) as
      | { email?: string; password?: string }
      | null;

    const email = body?.email?.trim().toLowerCase();
    const password = body?.password ?? "";

    if (!email) return jsonError("请输入邮箱");
    if (!password) return jsonError("请输入密码");

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return jsonError("账号或密码错误", 401);

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return jsonError("账号或密码错误", 401);

    await createSession(user.id);

    return NextResponse.json({
      ok: true,
      user: { id: user.id, email: user.email, name: user.name },
    });
  } catch {
    return jsonError("服务端认证异常：数据库未就绪", 500);
  }
}
