import fields from "./fields.json";
export type Row = Record<string, any>;
export type Data = Record<string, Row[]>;
export const models: Record<string, Record<string, string>> = fields;
export const options: Row = {
  gender: ["Female", "Male", "Other"],
  status: ["Active", "Inactive"],
  published: ["No", "Yes"],
  priority: ["Normal", "High", "Urgent"],
  audience: ["All", "Students", "Teachers"],
};
export function choices(m: string, k: string) {
  return m === "Attendance" && k === "status"
    ? ["Present", "Absent", "Late"]
    : options[k];
}
export const today = () => new Date().toISOString().slice(0, 10);
export const label = (s: string) =>
  s === "id"
    ? "ID"
    : s
        .replace(/Id$/, "")
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .replace(/^./, (c) => c.toUpperCase());
export function can(role: string, m: string) {
  return (
    m !== "ActivityLog" &&
    (role === "Admin" ||
      (role === "Teacher" && ["Attendance", "Marks"].includes(m)))
  );
}
export function lookup(d: Data, m: string, id: number) {
  return d[m]?.find((r) => r.id === Number(id)) || {};
}
export function display(d: Data, m: string, id: number): string {
  const r = lookup(d, m, id);
  if (!r.id) return "—";
  return r.name
    ? (r.code ? r.code + " · " : "") + r.name
    : Object.entries(models[m])
        .filter(([, v]) => models[v])
        .map(([k, v]) => display(d, v, r[k]))
        .join(" / ") ||
        r.title ||
        String(id);
}
export const total = (rows: Row[], key = "amount") =>
  rows.reduce((a, r) => a + r[key], 0);
export const average = (rows: Row[], key: string) =>
  rows.length ? Math.round(total(rows, key) / rows.length) : 0;
export function enrich(d: Data) {
  const find = (m: string, id: number) => lookup(d, m, id);
  for (const r of d.Student) {
    const c = find(
      "Class",
      d.Enrollment.find((e) => e.studentId === r.id)?.classId,
    );
    Object.assign(r, {
      classId: c.id,
      courseId: c.courseId,
      semesterId: c.semesterId,
    });
  }
  for (const r of d.Attendance) r.percent = r.status === "Absent" ? 0 : 100;
  for (const r of d.Marks) {
    const x = find("ExamSubject", r.examSubjectId);
    const percent = Math.round((100 * r.score) / x.maximum),
      pass = r.score >= x.passing;
    Object.assign(r, {
      date: x.date,
      assignmentId: x.assignmentId,
      maximum: x.maximum,
      percent,
      grade: !pass
        ? "F"
        : percent >= 90
          ? "A+"
          : percent >= 80
            ? "A"
            : percent >= 70
              ? "B"
              : percent >= 60
                ? "C"
                : "D",
      result: pass ? "Pass" : "Fail",
    });
  }
  for (const r of d.StudentFee) {
    const amount = find("FeeStructure", r.feeStructureId).amount,
      paid = total(d.FeePayment.filter((p) => p.studentFeeId === r.id)),
      pending = amount - paid;
    Object.assign(r, {
      amount,
      paid,
      pending,
      status: pending ? (r.dueDate < today() ? "Overdue" : "Pending") : "Paid",
    });
  }
  for (const r of d.FeePayment)
    r.studentId = find("StudentFee", r.studentFeeId).studentId;
  return d;
}
