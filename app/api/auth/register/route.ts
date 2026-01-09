import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession, jsonError } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as
    | { email?: string; password?: string; name?: string; phone?: string; code?: string }
    | null;

  const email = body?.email?.trim().toLowerCase();
  const password = body?.password ?? "";
  const name = body?.name?.trim() || null;
  const phone = body?.phone?.trim() || null;
  const code = body?.code?.trim() || null;

  if (!email) return jsonError("请输入邮箱");
  if (!password || password.length < 8) return jsonError("密码至少 8 位");

  if (phone && code) {
    const latest = await prisma.smsCode.findFirst({
      where: { phone },
      orderBy: { createdAt: "desc" },
    });
    if (!latest) return jsonError("验证码无效或已过期");
    if (latest.expiresAt.getTime() < Date.now()) return jsonError("验证码无效或已过期");
    const ok = await bcrypt.compare(code, latest.codeHash);
    if (!ok) return jsonError("验证码无效或已过期");
  }

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const user = await prisma.user.create({
      data: {
        email,
        name,
        phone,
        passwordHash,
      },
    });

    await createSession(user.id);

    return NextResponse.json({
      ok: true,
      user: { id: user.id, email: user.email, name: user.name },
    });
  } catch {
    return jsonError("该邮箱或手机号已被注册", 409);
  }
}
