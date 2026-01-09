import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ensureAuthDb, jsonError } from "@/lib/auth";

export const runtime = "nodejs";

function randomCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function POST(req: Request) {
  try {
    await ensureAuthDb();

    const body = (await req.json().catch(() => null)) as { phone?: string } | null;
    const phone = body?.phone?.trim();

    if (!phone) return jsonError("请输入手机号");

    const code = randomCode();
    const codeHash = await bcrypt.hash(code, 10);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 5);

    await prisma.smsCode.create({
      data: { phone, codeHash, expiresAt },
    });

    const payload: { ok: true; expiresInSec: number; code?: string } = {
      ok: true,
      expiresInSec: 300,
    };

    if (process.env.NODE_ENV !== "production") payload.code = code;

    return NextResponse.json(payload);
  } catch {
    return jsonError("服务端认证异常：数据库未就绪", 500);
  }
}
