import { useRef, useEffect, useState } from "react";
import {
  Data,
  Row,
  models,
  choices,
  display,
  lookup,
  label,
  today,
} from "../lib/core";
import { X } from "lucide-react";
export default function Editor({
  m,
  row,
  d,
  close,
  save,
}: {
  m: string;
  row: Row;
  d: Data;
  close: () => void;
  save: (r: Row) => Promise<void>;
}) {
  const [r, set] = useState<Row>({ ...row }),
    dialog = useRef<HTMLDialogElement>(null),
    [busy, wait] = useState(false),
    [error, msg] = useState("");
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const fields = { ...models[m] };
  if (m === "Student") fields.classId = "Class";
  if (["Student", "Teacher"].includes(m)) fields.password = "password";
  const assignment = lookup(
    d,
    "TeacherAssignment",
    r.assignmentId || lookup(d, "ExamSubject", r.examSubjectId).assignmentId,
  );
  return (
    <dialog ref={dialog} onCancel={close}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          try {
            await save({
              ...r,
              ...Object.fromEntries(new FormData(e.currentTarget)),
            });
          } catch (e: any) {
            msg(e.message);
            wait(false);
          }
        }}
      >
        <div className="bar">
          <h3>
            {r.id ? "Edit" : "Add"} {label(m)}
          </h3>
          <button type="button" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <div className="grid sm:grid-cols-2 gap-x-4">
          {Object.entries(fields)
            .sort(
              ([a], [b]) =>
                Number(a === "studentId") - Number(b === "studentId"),
            )
            .map(([k, type]) => {
              const list = choices(m, k),
                props = {
                  name: k,
                  required: k !== "remarks" && !(r.id && k === "password"),
                  value: r[k] ?? (type === "date" ? today() : ""),
                  onChange: (e: any) =>
                    set({
                      ...r,
                      [k]: e.target.value,
                      ...(k === "assignmentId" || k === "examSubjectId"
                        ? { studentId: "" }
                        : {}),
                    }),
                };
              return (
                <label key={k}>
                  {label(k)}
                  {!props.required ? " (optional)" : ""}
                  {list || models[type] ? (
                    <select {...props}>
                      <option value="">Select…</option>
                      {list
                        ? list.map((v: string) => <option key={v}>{v}</option>)
                        : d[type]
                            .filter(
                              (x) =>
                                type !== "Student" ||
                                !assignment.id ||
                                x.classId === assignment.classId,
                            )
                            .map((x) => (
                              <option key={x.id} value={x.id}>
                                {display(d, type, x.id)}
                              </option>
                            ))}
                    </select>
                  ) : (
                    <input
                      {...props}
                      type={type}
                      min={0}
                      minLength={type === "password" ? 8 : undefined}
                      max={
                        k === "score"
                          ? lookup(d, "ExamSubject", r.examSubjectId).maximum
                          : undefined
                      }
                    />
                  )}
                </label>
              );
            })}
        </div>
        <p role="alert">{error}</p>
        <button disabled={busy} className="btn">
          {busy ? "Saving…" : "Save record"}
        </button>
      </form>
    </dialog>
  );
}
