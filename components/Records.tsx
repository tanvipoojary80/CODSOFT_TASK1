import { useState } from "react";
import {
  Data,
  Row,
  models,
  can,
  display,
  lookup,
  label,
  total,
  average,
  today,
} from "../lib/core";
import { request } from "./common";
import Editor from "./Editor";
import { Plot } from "./Dashboard";
import { Pencil, Trash2, Plus, Printer, Download } from "lucide-react";
export default function Records({
  m,
  d,
  role,
  reload,
  person,
  readOnly,
  open,
}: {
  m: string;
  d: Data;
  role: string;
  reload: () => Promise<void>;
  person: number;
  readOnly: boolean;
  open: (id: number) => void;
}) {
  const [q, search] = useState(""),
    [sort, order] = useState("id"),
    [desc, reverse] = useState(true),
    [page, go] = useState(0),
    [edit, set] = useState<Row | null>(null),
    [filters, change] = useState<Row>({}),
    [receipt, print] = useState<Row | null>(null);
  const editable = !readOnly && can(role, m),
    ref: Row = {
      assignmentId: "TeacherAssignment",
      courseId: "Course",
      semesterId: "Semester",
      classId: "Class",
      studentId: "Student",
      ...models[m],
    };
  const show = (r: Row, k: string) =>
    models[ref[k]] ? display(d, ref[k], r[k]) : String(r[k] ?? "—");
  const keys = [
    ...new Set([
      ...Object.keys(d[m][0] || models[m]),
      ...Object.keys(models[m]).filter((k) => d[m].some((r) => k in r)),
    ]),
  ].filter((k) => !(m === "Attendance" && k === "percent"));
  const student = (r: Row) =>
    m === "Student" ? r : lookup(d, "Student", r.studentId);
  const rows = d[m]
    .filter((r) => {
      const s = student(r),
        a = lookup(d, "TeacherAssignment", r.assignmentId),
        c =
          m === "Class"
            ? r
            : lookup(d, "Class", a.classId || r.classId || s.classId),
        date = r.date || r.admissionDate || r.dueDate || r.joiningDate;
      return (
        (!person || s.id === person) &&
        (!filters.course || c.courseId == filters.course) &&
        (!filters.status || r.status === filters.status) &&
        (!filters.class || c.id == filters.class) &&
        (!filters.assignment || r.assignmentId == filters.assignment) &&
        (!filters.exam || r.examSubjectId == filters.exam) &&
        (!filters.from || date >= filters.from) &&
        (!filters.to || date <= filters.to) &&
        keys
          .map((k) => show(r, k))
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase())
      );
    })
    .sort(
      (a, b) =>
        show(a, sort).localeCompare(show(b, sort), undefined, {
          numeric: true,
        }) * (desc ? -1 : 1),
    );
  const excel = () => {
    const csv = [
      keys.map((k) => (k === "id" ? "ID" : label(k))),
      ...rows.map((r) => keys.map((k) => show(r, k))),
    ]
      .map((line) =>
        line
          .map(
            (v) =>
              '"' +
              v.replace(/^[\s]*[=+@-]/, "'$&").replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv" }),
    );
    a.download = m + ".csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const att = m === "Attendance",
    marks = m === "Marks",
    fees = m === "StudentFee",
    roster = att || marks;
  const filter = (key: string, type?: string) => {
    const props = {
      value: filters[key] || "",
      onChange: (e: any) => {
        go(0);
        change({ ...filters, [key]: e.target.value });
      },
      "aria-label": key,
    };
    return type ? (
      <select {...props}>
        <option value="">All {label(type)}s</option>
        {d[type].map((r) => (
          <option key={r.id} value={r.id}>
            {display(d, type, r.id)}
          </option>
        ))}
      </select>
    ) : (
      <label>
        {label(key)} <input type="date" {...props} />
      </label>
    );
  };
  const target = att
    ? filters.assignment
    : lookup(d, "ExamSubject", filters.exam).assignmentId;
  const cls = lookup(d, "TeacherAssignment", target).classId;
  const date = filters.from || today();
  const pct = average(rows, "percent");
  return (
    <>
      <div className="tools noprint">
        <input
          placeholder="Search records…"
          aria-label="Search"
          value={q}
          onChange={(e) => {
            search(e.target.value);
            go(0);
          }}
        />
        {(m === "Class" ||
          keys.includes("studentId") ||
          m === "Student" ||
          keys.includes("classId") ||
          keys.includes("assignmentId")) &&
          filter("course", "Course")}
        {(roster || m === "Student") && filter("class", "Class")}
        {keys.includes("status") && (
          <select
            aria-label="Status"
            value={filters.status || ""}
            onChange={(e) => {
              go(0);
              change({ ...filters, status: e.target.value });
            }}
          >
            <option value="">All statuses</option>
            {Array.from(new Set(d[m].map((r) => r.status))).map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        )}
        {att && filter("assignment", "TeacherAssignment")}
        {marks && filter("exam", "ExamSubject")}
        {keys.some((k) => /date$/i.test(k)) && (
          <>
            {filter("from")}
            {filter("to")}
          </>
        )}
        <button
          onClick={() => {
            search("");
            change({});
            go(0);
          }}
        >
          Reset filters
        </button>
        <button className="btn secondary" onClick={excel}>
          <Download /> CSV
        </button>
        <button className="btn secondary" onClick={() => window.print()}>
          <Printer />
          {marks ? "Report card" : "Print"}
        </button>
        {editable && (
          <button
            className="btn"
            onClick={() =>
              set({
                studentId: person || "",
                assignmentId: filters.assignment,
                examSubjectId: filters.exam,
              })
            }
          >
            <Plus />
            Add {label(m)}
          </button>
        )}
      </div>
      {editable && roster && (
        <article className="mb-4 noprint">
          <h3>Class register</h3>
          <p>
            Select{" "}
            {att ? "a teacher assignment and From date" : "an exam subject"}{" "}
            above to enter {att ? "attendance for " + date : "marks"}.
          </p>
          <div className="tools">
            {cls &&
              d.Student.filter(
                (s) => s.classId === cls && (!person || s.id === person),
              ).map((s) => {
                const old = d[m].find(
                  (r) =>
                    r.studentId === s.id &&
                    (att
                      ? r.assignmentId == target && r.date === date
                      : r.examSubjectId == filters.exam),
                );
                return (
                  <button
                    key={s.id}
                    className="btn secondary"
                    onClick={() =>
                      set(
                        old || {
                          studentId: s.id,
                          assignmentId: target,
                          examSubjectId: filters.exam,
                          date,
                        },
                      )
                    }
                  >
                    {s.name} · {old ? old.status || old.score : "Enter"}
                  </button>
                );
              })}
          </div>
        </article>
      )}
      {roster && rows.length > 0 && (
        <article className="mb-4">
          <h3 className={att && pct < 75 ? "danger" : ""}>
            Average {att ? "attendance" : "score"} · {pct}%
          </h3>
          {[...new Set(rows.map((r) => r.assignmentId))].map((id) => {
            const value = average(
              rows.filter((r) => r.assignmentId === id),
              "percent",
            );
            return (
              <p key={id} className={att && value < 75 ? "danger" : ""}>
                {display(d, "TeacherAssignment", id)} · {value}%
              </p>
            );
          })}
        </article>
      )}
      {(fees || m === "FeePayment") && (
        <article className="mb-4">
          Total ₹{total(rows)}{" "}
          {fees &&
            " · Paid ₹" +
              total(rows, "paid") +
              " · Pending ₹" +
              total(rows, "pending")}
        </article>
      )}
      {m === "Student" && role === "Admin" && (
        <article className="mb-4">
          {d.Course.map((c) => (
            <span key={c.id} className="mr-4">
              {c.name} · {rows.filter((s) => s.courseId === c.id).length}
            </span>
          ))}
        </article>
      )}
      {role === "Admin" &&
        (roster || fees || ["Student", "FeePayment"].includes(m)) && (
          <Plot
            title={label(m) + " by month"}
            rows={rows}
            k={fees ? "dueDate" : m === "Student" ? "admissionDate" : "date"}
            metric={
              roster
                ? "percent"
                : fees
                  ? "pending"
                  : m === "FeePayment"
                    ? "amount"
                    : undefined
            }
          />
        )}
      <div className="sheet" tabIndex={0}>
        <table>
          <thead>
            <tr>
              {(editable || m === "FeePayment" || m === "Student") && (
                <th className="noprint">Actions</th>
              )}
              {keys.map((k) => (
                <th key={k}>
                  <button
                    onClick={() => {
                      order(k);
                      reverse(!desc);
                    }}
                  >
                    {label(k)} {sort === k ? (desc ? "↓" : "↑") : ""}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={r.id}
                className={Math.floor(i / 10) !== page ? "off" : ""}
              >
                {(editable || m === "FeePayment" || m === "Student") && (
                  <td className="noprint">
                    <div className="flex gap-3 text-violet-500">
                      {m === "Student" && (
                        <button onClick={() => open(r.id)}>Records</button>
                      )}
                      {m === "FeePayment" && (
                        <button onClick={() => print(r)}>Receipt</button>
                      )}
                      {editable && (
                        <>
                          <button aria-label="Edit" onClick={() => set(r)}>
                            <Pencil />
                          </button>
                          <button
                            aria-label="Delete"
                            onClick={async () => {
                              if (
                                confirm(
                                  "Delete " + label(m) + " #" + r.id + "?",
                                )
                              )
                                try {
                                  await request(m, { id: r.id }, "DELETE");
                                  go(0);
                                  await reload();
                                } catch (e: any) {
                                  alert(e.message);
                                }
                            }}
                          >
                            <Trash2 />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                )}
                {keys.map((k) => (
                  <td
                    key={k}
                    className={
                      ["Overdue", "Absent", "Fail"].includes(r[k])
                        ? "danger"
                        : ""
                    }
                  >
                    {show(r, k)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="p-6">No matching records</p>}
      </div>
      <div className="bar noprint">
        <p>{rows.length} records</p>
        <button disabled={!page} onClick={() => go(page - 1)}>
          Previous
        </button>
        {page + 1}
        <button
          disabled={(page + 1) * 10 >= rows.length}
          onClick={() => go(page + 1)}
        >
          Next
        </button>
      </div>
      {edit && (
        <Editor
          d={d}
          m={m}
          row={edit}
          close={() => set(null)}
          save={async (r) => {
            await request(m, r, r.id ? "PUT" : "POST");
            await reload();
            set(null);
          }}
        />
      )}
      {receipt && (
        <div
          className="receipt center"
          role="dialog"
          aria-label="Payment receipt"
        >
          <article>
            <h2>EduManage · Receipt #{receipt.id}</h2>
            <p>{receipt.date}</p>
            <h3>{display(d, "StudentFee", receipt.studentFeeId)}</h3>
            <h2>Received ₹{receipt.amount.toLocaleString("en-IN")}</h2>
            <div className="tools noprint">
              <button className="btn" onClick={() => window.print()}>
                Print / Save PDF
              </button>
              <button onClick={() => print(null)}>Close</button>
            </div>
          </article>
        </div>
      )}
    </>
  );
}
