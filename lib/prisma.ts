import { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

function ensureDatabaseUrl() {
  if (process.env.DATABASE_URL) return;
  const isVercel = Boolean(process.env.VERCEL);
  if (isVercel) {
    const src = path.join(process.cwd(), "prisma", "dev.db");
    const dst = "/tmp/insightflow.db";
    try {
      if (!fs.existsSync(dst)) fs.copyFileSync(src, dst);
    } catch {}
    process.env.DATABASE_URL = `file:${dst}`;
    return;
  }
  process.env.DATABASE_URL = "file:./prisma/dev.db";
}

ensureDatabaseUrl();

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
