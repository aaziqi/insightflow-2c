import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createSession, ensureAuthDb, jsonError } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    await ensureAuthDb();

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
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return jsonError("该邮箱或手机号已被注册", 409);
    }
    return jsonError("服务端认证异常：数据库未就绪", 500);
  }
}
