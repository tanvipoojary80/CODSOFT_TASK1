const { PrismaClient } = require("@prisma/client");
const { z } = require("zod");
const bcrypt = require("bcrypt");
const db = new PrismaClient();
async function run() {
  const email = z
    .string()
    .trim()
    .toLowerCase()
    .email()
    .parse(process.env.ADMIN_EMAIL);
  const password = z
    .string()
    .min(14)
    .refine((s) => Buffer.byteLength(s) <= 72)
    .parse(process.env.ADMIN_PASSWORD);
  if (await db.user.count())
    throw Error("Bootstrap requires an empty User table");
  await db.user.create({
    data: { role: "Admin", email, hash: await bcrypt.hash(password, 12) },
  });
}
run().finally(() => db.$disconnect());
