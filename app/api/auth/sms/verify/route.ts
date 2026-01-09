import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ensureAuthDb, jsonError } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    await ensureAuthDb();

    const body = (await req.json().catch(() => null)) as { phone?: string; code?: string } | null;
    const phone = body?.phone?.trim();
    const code = body?.code?.trim();

    if (!phone) return jsonError("请输入手机号");
    if (!code) return jsonError("请输入验证码");

    const latest = await prisma.smsCode.findFirst({
      where: { phone },
      orderBy: { createdAt: "desc" },
    });

    if (!latest) return jsonError("验证码无效或已过期", 400);
    if (latest.expiresAt.getTime() < Date.now()) return jsonError("验证码无效或已过期", 400);

    const ok = await bcrypt.compare(code, latest.codeHash);
    if (!ok) return jsonError("验证码无效或已过期", 400);

    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("服务端认证异常：数据库未就绪", 500);
  }
}
