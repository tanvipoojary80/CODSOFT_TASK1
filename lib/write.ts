import { z } from "zod";
import bcrypt from "bcrypt";
import { models, choices, can, today, Row, Data, lookup } from "./core";
import { fail } from "./auth";
import { delegate } from "./db";
export const password = z
  .string()
  .min(8)
  .max(72)
  .refine((s) => Buffer.byteLength(s) <= 72);
export const email = z.string().trim().toLowerCase().email();
const positive = z.coerce.number().int().positive().max(2000000000);
export async function write(
  t: any,
  u: Row,
  d: Data,
  m: string,
  method: string,
  body: Row,
) {
  if (!Object.hasOwn(models, m) || !can(u.role, m)) fail(403, "Access denied");
  const table = delegate(t, m),
    id = method === "POST" ? undefined : positive.parse(body.id);
  let savedId = id;
  const old = lookup(d, m, id!);
  if (id && !old.id) fail(403, "Record unavailable");
  const account = ["Student", "Teacher"].includes(m);
  if (method === "DELETE") {
    await table.delete({ where: { id } });
  } else {
    const data: Row = {};
    for (const [k, type] of Object.entries(models[m])) {
      const list = choices(m, k);
      const schema = list
        ? z.enum(list)
        : type === "date"
          ? z.iso.date()
          : type === "email"
            ? email
            : type === "text"
              ? z
                  .string()
                  .trim()
                  .min(k === "remarks" ? 0 : 1)
                  .max(2000)
              : k === "score" || k === "passing"
                ? z.coerce.number().int().nonnegative()
                : positive;
      if ((body[k] === "" && k !== "remarks") || body[k] == null)
        fail(422, "Check " + k);
      if (
        !["number", "date", "email", "text"].includes(type) ||
        type === "number"
      ) {
        if (
          !["string", "number"].includes(typeof body[k]) ||
          !/^\d+$/.test(String(body[k]))
        )
          fail(422, "Enter a whole number for " + k);
      }
      const field = schema.safeParse(body[k]);
      if (!field.success) fail(422, "Invalid value for " + k);
      data[k] = field.data;
      if (models[type] && !lookup(d, type, data[k]).id)
        fail(403, "Selection unavailable");
    }
    if (account) {
      const user: Row = { email: data.email };
      if (!id || body.password)
        user.hash = await bcrypt.hash(password.parse(body.password), 12);
      data.relatedUser = id
        ? { update: { ...user, version: { increment: 1 } } }
        : { create: { ...user, role: m } };
      if (m === "Student" && body.classId) {
        const classId = positive.parse(body.classId);
        data.relatedEnrollment = id
          ? { upsert: { create: { classId }, update: { classId } } }
          : { create: { classId } };
      }
    }
    if (["Marks", "Attendance"].includes(m)) {
      const x = lookup(d, "ExamSubject", data.examSubjectId),
        a = lookup(d, "TeacherAssignment", data.assignmentId || x.assignmentId);
      if (
        !d.Enrollment.some(
          (e) => e.classId === a.classId && e.studentId === data.studentId,
        )
      )
        fail(422, "Choose an enrolled student");
      if (data.score > x.maximum) fail(422, "Score exceeds maximum");
    }
    if (
      m === "ExamSubject" &&
      (data.passing > data.maximum ||
        (id &&
          d.Marks.some(
            (r) =>
              r.examSubjectId === id &&
              (r.score > data.maximum ||
                old.assignmentId !== data.assignmentId),
          )))
    )
      fail(422, "Check marks and subject");
    if (m === "FeePayment") {
      const b = lookup(d, "StudentFee", data.studentFeeId);
      if (
        data.amount >
        b.pending + (old.studentFeeId === b.id ? old.amount : 0)
      )
        fail(422, "Payment exceeds balance");
    }
    if (
      (m === "StudentFee" &&
        old.paid &&
        (old.studentId !== data.studentId ||
          old.feeStructureId !== data.feeStructureId)) ||
      (m === "FeeStructure" &&
        id &&
        d.StudentFee.some(
          (r) => r.feeStructureId === id && r.paid > data.amount,
        ))
    )
      fail(422, "Check existing payments");
    if (
      m === "TeacherAssignment" &&
      id &&
      (data.classId !== old.classId || data.subjectId !== old.subjectId) &&
      (d.Attendance.some((r) => r.assignmentId === id) ||
        d.ExamSubject.some((r) => r.assignmentId === id))
    )
      fail(409, "Assignment has academic history");
    if (id) await table.update({ where: { id }, data });
    else savedId = (await table.create({ data })).id;
  }
  await t.activityLog.create({
    data: {
      name:
        u.email +
        " · " +
        ({ POST: "Created", PUT: "Updated", DELETE: "Deleted" } as Row)[
          method
        ] +
        " " +
        m,
      date: today(),
    },
  });
  return { id: savedId };
}
