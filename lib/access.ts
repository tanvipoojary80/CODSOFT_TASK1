import { models, Data, Row, today, enrich } from "./core";
import { delegate } from "./db";
export async function snapshot(t: any, u: Row) {
  const d: Data = {};
  for (const m of Object.keys(models))
    d[m] = await delegate(t, m).findMany({ orderBy: { id: "desc" } });
  if (u.role !== "Admin") {
    const student = u.role === "Student";
    const keep = (m: string, p: (r: Row) => boolean) => (d[m] = d[m].filter(p));
    const has = (m: string, id: number, k = "id") =>
      d[m].some((r) => r[k] === id);
    keep("TeacherAssignment", (r) =>
      student
        ? d.Enrollment.some(
            (e) => e.studentId === u.studentId && e.classId === r.classId,
          )
        : r.teacherId === u.teacherId,
    );
    keep("Enrollment", (r) =>
      student
        ? r.studentId === u.studentId
        : has("TeacherAssignment", r.classId, "classId"),
    );
    keep("Student", (r) =>
      student ? r.id === u.studentId : has("Enrollment", r.id, "studentId"),
    );
    if (!student)
      d.Student = d.Student.map(({ id, name, code }) => ({ id, name, code }));
    keep("Teacher", (r) =>
      student
        ? has("TeacherAssignment", r.id, "teacherId")
        : r.id === u.teacherId,
    );
    if (student) d.Teacher = d.Teacher.map(({ id, name }) => ({ id, name }));
    keep(
      "Class",
      (r) =>
        has("Enrollment", r.id, "classId") ||
        has("TeacherAssignment", r.id, "classId"),
    );
    for (const m of ["Course", "Semester"])
      keep(m, (r) => has("Class", r.id, m.toLowerCase() + "Id"));
    keep(
      "Department",
      (r) =>
        has("Course", r.id, "departmentId") ||
        has("Teacher", r.id, "departmentId"),
    );
    keep("Subject", (r) => has("TeacherAssignment", r.id, "subjectId"));
    keep("Attendance", (r) =>
      student
        ? r.studentId === u.studentId
        : has("TeacherAssignment", r.assignmentId) &&
          has("Student", r.studentId),
    );
    keep("ExamSubject", (r) => has("TeacherAssignment", r.assignmentId));
    keep("Examination", (r) => has("ExamSubject", r.id, "examinationId"));
    keep(
      "Marks",
      (r) =>
        has("Student", r.studentId) &&
        d.ExamSubject.some(
          (x) =>
            x.id === r.examSubjectId &&
            (!student ||
              d.Examination.some(
                (e) => e.id === x.examinationId && e.published === "Yes",
              )),
        ),
    );
    keep("StudentFee", (r) => student && r.studentId === u.studentId);
    keep("FeeStructure", (r) => has("StudentFee", r.id, "feeStructureId"));
    keep("FeePayment", (r) => has("StudentFee", r.studentFeeId));
    keep(
      "Announcement",
      (r) => r.date <= today() && ["All", u.role + "s"].includes(r.audience),
    );
    d.ActivityLog = [];
  }
  return enrich(d);
}
