import jwt from "jsonwebtoken";
import { db } from "./db";
import { Row } from "./core";
export function fail(status: number, message: string): never {
  throw Object.assign(new Error(message), { status });
}
function signingKey() {
  const key = process.env.JWT_SECRET;
  if (!key || key.length < 32) fail(500, "Session configuration unavailable");
  return key;
}
export function cookie(u?: Row) {
  const token = u
    ? jwt.sign({ id: u.id, v: u.version }, signingKey(), {
        expiresIn: "8h",
      })
    : "";
  return (
    "edu=" +
    token +
    "; HttpOnly; SameSite=Strict; Path=/; Max-Age=" +
    (u ? 28800 : 0) +
    (process.env.APP_ORIGIN?.startsWith("https://") ? "; Secure" : "")
  );
}
export async function session(token?: string) {
  let p: Row;
  try {
    p = jwt.verify(token || "", signingKey(), {
      algorithms: ["HS256"],
    }) as Row;
  } catch {
    return null;
  }
  const u = await db.user.findUnique({
    where: { id: p.id },
    include: { student: true, teacher: true },
  });
  return u &&
    u.version === p.v &&
    (u.role === "Admin" || (u.student || u.teacher)?.status === "Active")
    ? u
    : null;
}
