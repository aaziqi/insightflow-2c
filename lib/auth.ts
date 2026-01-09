import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE_NAME = "if_session";

let authDbReady: Promise<void> | null = null;

async function ensureAuthDbReady() {
  if (authDbReady) return authDbReady;
  authDbReady = (async () => {
    await prisma.$executeRawUnsafe(`PRAGMA foreign_keys = ON;`);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "User" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "email" TEXT NOT NULL,
        "phone" TEXT,
        "name" TEXT,
        "passwordHash" TEXT NOT NULL,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "Session" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "token" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        "expiresAt" DATETIME NOT NULL,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "SmsCode" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "phone" TEXT NOT NULL,
        "codeHash" TEXT NOT NULL,
        "expiresAt" DATETIME NOT NULL,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");`);
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "User_phone_key" ON "User"("phone");`);
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "Session_token_key" ON "Session"("token");`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "Session_userId_idx" ON "Session"("userId");`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "Session_expiresAt_idx" ON "Session"("expiresAt");`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "SmsCode_phone_idx" ON "SmsCode"("phone");`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "SmsCode_expiresAt_idx" ON "SmsCode"("expiresAt");`);
  })().catch((e) => {
    authDbReady = null;
    throw e;
  });
  return authDbReady;
}

export async function ensureAuthDb() {
  await ensureAuthDbReady();
}

export async function ensureSeedUsers() {
  await ensureAuthDbReady();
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
  await ensureAuthDbReady();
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
  await ensureAuthDbReady();
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { token } });
  }
  cookies().delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser() {
  await ensureAuthDbReady();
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
