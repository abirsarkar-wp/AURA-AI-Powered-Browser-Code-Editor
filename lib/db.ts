import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

// Cloudflare Workers can't reuse a socket across requests, so each pooled connection is used once.
// shortcut: one new DB connection per query, upgrade to Cloudflare Hyperdrive if latency matters.
export const db =
  globalForPrisma.prisma ||
  new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, maxUses: 1 }) })

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db
