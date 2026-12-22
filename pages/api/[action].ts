import type { NextApiRequest, NextApiResponse } from "next";
import bcrypt from "bcrypt";
import { z } from "zod";
import { db } from "../../lib/db";
import { cookie, session, fail } from "../../lib/auth";
import { snapshot } from "../../lib/access";
import { write, password, email } from "../../lib/write";
import { models, Row } from "../../lib/core";
// Bound failed attempts per server instance. Also set upstream limits for multi-instance hosting.
const attempts = new Map<string, { count: number; until: number }>();
export default async function api(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "private, no-store");
  try {
    const { action: m } = req.query,
      method = req.method!,
      b = req.body;
    if (typeof m !== "string") fail(404, "Unknown endpoint");
    if (
      method !== "GET" &&
      (!process.env.APP_ORIGIN ||
        req.headers.origin !== process.env.APP_ORIGIN ||
        !req.headers["content-type"]?.startsWith("application/json"))
    )
      fail(403, "Invalid origin");
    if (method !== "GET") z.record(z.string(), z.unknown()).parse(b);
    if (m === "login" && method === "POST") {
      const address = email.parse(b.email);
      const now = Date.now();
      for (const [key, entry] of attempts)
        if (entry.until <= now) attempts.delete(key);
      const bucket = attempts.get(address) ?? { count: 0, until: now + 300000 };
      if (bucket.count >= 10 || attempts.size >= 5000)
        fail(429, "Please try again in five minutes");
      bucket.count++;
      attempts.set(address, bucket);
      const user = await db.user.findUnique({
        where: { email: address },
        include: { student: true, teacher: true },
      });
      if (
        !user ||
        (user.role !== "Admin" &&
          (user.student || user.teacher)?.status !== "Active") ||
        !(await bcrypt.compare(password.parse(b.password), user.hash))
      )
        fail(401, "Invalid credentials or inactive account");
      attempts.delete(address);
      res.setHeader("Set-Cookie", cookie(user));
      return res.json({ role: user.role });
    }
    const u = await session(req.cookies.edu);
    if (!u) fail(401, "Sign in again");
    if (method === "POST" && ["logout", "password"].includes(m)) {
      if (m === "password" && process.env.READ_ONLY_DEMO === "true")
        fail(403, "Passwords are locked in the public demo");
      let hash;
      if (m === "password") {
        if (!(await bcrypt.compare(password.parse(b.current), u.hash)))
          fail(422, "Incorrect current password");
        hash = await bcrypt.hash(password.parse(b.password), 12);
      }
      await db.user.update({
        where: { id: u.id },
        data: { hash, version: { increment: 1 } },
      });
      res.setHeader("Set-Cookie", cookie());
      return res.json({});
    }
    if (method === "GET") {
      const data = await snapshot(db, u);
      if (m === "dashboard")
        return res.json({ role: u.role, email: u.email, data });
      if (!Object.hasOwn(models, m)) fail(404, "Unknown resource");
      const { q = "", page = 1 } = z
        .object({
          q: z.string().max(100).optional(),
          page: z.coerce.number().int().positive().optional(),
        })
        .parse(req.query);
      const rows = data[m].filter((r) =>
        Object.values(r).join(" ").toLowerCase().includes(q.toLowerCase()),
      );
      return res.json({
        count: rows.length,
        rows: rows.slice((page - 1) * 20, page * 20),
      });
    }
    if (!["POST", "PUT", "DELETE"].includes(method))
      fail(405, "Unsupported method");
    if (process.env.READ_ONLY_DEMO === "true")
      fail(403, "Public demo is read-only");
    const saved = await db.$transaction(
      async (t) =>
        write(
          t,
          u,
          await snapshot(t, u),
          m,
          method,
          z.record(z.string(), z.unknown()).parse(b),
        ),
      { isolationLevel: "Serializable", timeout: 15000 },
    );
    res.status(method === "POST" ? 201 : 200).json(saved);
  } catch (err) {
    const e = err as Row;
    const conflict = ["P2002", "P2003", "P2034"].includes(e.code);
    res
      .status(
        e.status || (err instanceof z.ZodError ? 422 : conflict ? 409 : 500),
      )
      .json({
        error: e.status
          ? e.message
          : err instanceof z.ZodError
            ? "Check required fields, formats and password length (8–72 bytes)"
            : conflict
              ? "Duplicate, linked or concurrently modified record"
              : "Unable to process request",
      });
  }
}
