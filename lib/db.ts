import { PrismaClient } from "@prisma/client";
const globalDb = globalThis as unknown as { db: PrismaClient };
export const db = (globalDb.db ??= new PrismaClient());
export const delegate = (t: any, m: string) =>
  t[m[0].toLowerCase() + m.slice(1)];
