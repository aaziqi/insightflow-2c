import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE_NAME = "if_session";

export async function ensureSeedUsers() {
  if (process.env.NODE_ENV === "production") return;
  const count = await prisma.user.count();
  if (count > 0) return;

  const passwordHash = await bcrypt.hash("Test@123456", 10);

  await prisma.user.createMany({
    data: [
      { email: "test1@insightflow.local", name: "Test User 1", passwordHash },
      { email: "test2@insightflow.local", name: "Test User 2", passwordHash },
      { email: "test3@insightflow.local", name: "Test User 3", passwordHash },
    ],
  });
}

export async function createSession(userId: string) {
  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 14);

  await prisma.session.create({
    data: {
      token,
      userId,
      expiresAt,
    },
  });

  cookies().set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSession() {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { token } });
  }
  cookies().delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser() {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!session) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    await prisma.session.deleteMany({ where: { token } });
    cookies().delete(SESSION_COOKIE_NAME);
    return null;
  }

  return session.user;
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ ok: false, message }, { status });
}

