import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Data, Row, total, average, display, today } from "../lib/core";
import {
  Users,
  GraduationCap,
  BookOpen,
  CalendarCheck,
  Wallet,
  Clock,
} from "lucide-react";
export function Plot({
  title,
  rows,
  k,
  metric,
}: {
  title: string;
  rows: Row[];
  k: string;
  metric?: string;
}) {
  const groups = [...new Set(rows.map((r) => String(r[k]).slice(0, 7)))]
    .sort()
    .slice(-8);
  return (
    <article>
      <h3>{title}</h3>
      {!groups.length ? (
        "No records yet"
      ) : (
        <ResponsiveContainer width="100%" height={190}>
          <BarChart
            data={groups.map((name) => {
              const a = rows.filter((r) => String(r[k]).startsWith(name));
              return {
                name,
                value:
                  metric === "percent"
                    ? average(a, metric)
                    : metric
                      ? total(a, metric)
                      : a.length,
              };
            })}
          >
            <CartesianGrid vertical={false} stroke="#8882" />
            <XAxis dataKey="name" fontSize={10} />
            <YAxis width={48} fontSize={11} />
            <Tooltip contentStyle={{ color: "#222" }} />
            <Bar dataKey="value" fill="#8166ee" radius={[5, 5, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </article>
  );
}
export default function Dashboard({ d, role }: { d: Data; role: string }) {
  const admin = role === "Admin",
    student = role === "Student",
    a = student ? d.Student[0] : d.Teacher[0],
    att =
      role === "Teacher"
        ? d.Attendance.filter((r) => r.date === today())
        : d.Attendance;
  const cards = admin
    ? [
        ["Students", d.Student.length],
        ["Teachers", d.Teacher.length],
        ["Courses", d.Course.length],
      ]
    : student
      ? [
          ["Course", display(d, "Course", a.courseId)],
          ["Semester", display(d, "Semester", a.semesterId)],
        ]
      : [
          ["Students", d.Student.length],
          ["Classes", d.Class.length],
          ["Subjects", d.Subject.length],
        ];
  cards.push([
    role === "Teacher" ? "Attendance today" : "Attendance",
    att.length ? average(att, "percent") + "%" : "—",
  ]);
  if (!admin)
    cards.push([
      "Average score",
      d.Marks.length ? average(d.Marks, "percent") + "%" : "—",
    ]);
  if (role !== "Teacher")
    cards.push(
      [
        student ? "Paid" : "Collected",
        "₹" + total(d.FeePayment).toLocaleString("en-IN"),
      ],
      ["Pending", "₹" + total(d.StudentFee, "pending").toLocaleString("en-IN")],
    );
  return (
    <>
      <p className="mb-5">
        Welcome back, {admin ? "Administrator" : a.name} · {today()}
      </p>
      <div className="gridcards stats">
        {cards.map(([name, value], i) => {
          const Icon = [
            Users,
            GraduationCap,
            BookOpen,
            CalendarCheck,
            Wallet,
            Clock,
          ][i];
          return (
            <article key={name}>
              <i>
                <Icon />
              </i>
              <p>{name}</p>
              <strong
                className={
                  String(name).includes("Attendance") &&
                  parseFloat(String(value)) < 75
                    ? "danger"
                    : ""
                }
              >
                {value}
              </strong>
            </article>
          );
        })}
      </div>
      <div className="gridcards charts">
        {admin && (
          <Plot title="Monthly enrolment" rows={d.Student} k="admissionDate" />
        )}
        <Plot
          title="Attendance (%)"
          rows={d.Attendance}
          k="date"
          metric="percent"
        />
        {admin ? (
          <Plot
            title="Fee collections (₹)"
            rows={d.FeePayment}
            k="date"
            metric="amount"
          />
        ) : (
          <Plot
            title="Performance (%)"
            rows={d.Marks}
            k="date"
            metric="percent"
          />
        )}
      </div>
      <div className="gridcards charts">
        {[
          ...(admin
            ? ["ActivityLog"]
            : role === "Teacher"
              ? ["TeacherAssignment"]
              : []),
          "ExamSubject",
          "Announcement",
        ].map((m) => {
          const rows =
            m === "ExamSubject"
              ? d[m]
                  .filter((r) => r.date >= today())
                  .sort((a, b) => a.date.localeCompare(b.date))
              : d[m];
          return (
            <article key={m}>
              <h3>
                {
                  {
                    ActivityLog: "Recent activity",
                    ExamSubject: "Upcoming exams",
                    Announcement: "Announcements",
                    TeacherAssignment: "My classes",
                  }[m]
                }
              </h3>
              {!rows.length && "Nothing scheduled"}
              {rows.slice(0, 5).map((r) => (
                <div className="item" key={r.id}>
                  {r.title || r.name || display(d, m, r.id)}
                  <p>
                    {r.date} {r.message}
                  </p>
                </div>
              ))}
            </article>
          );
        })}
      </div>
    </>
  );
}
