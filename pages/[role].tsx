import { useState, useEffect } from "react";
import type { GetServerSideProps } from "next";
import { session } from "../lib/auth";
import { Data, Row, label, display } from "../lib/core";
import { Logo, request } from "../components/common";
import Dashboard from "../components/Dashboard";
import Records from "../components/Records";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  Wallet,
  Megaphone,
  ChartColumn,
  Settings,
  LogOut,
  Menu,
  Moon,
  Sun,
  UserRound,
} from "lucide-react";
export const getServerSideProps: GetServerSideProps = async (ctx) => {
  const u = await session(ctx.req.cookies.edu);
  if (!u || ctx.params?.role !== u.role.toLowerCase())
    return {
      redirect: {
        destination: u ? "/" + u.role.toLowerCase() : "/login",
        permanent: false,
      },
    };
  return {
    props: {
      role: u.role,
      email: u.email,
      readOnly: process.env.READ_ONLY_DEMO === "true",
    },
  };
};
export default function Portal({
  role,
  email,
  readOnly,
}: {
  role: string;
  email: string;
  readOnly: boolean;
}) {
  const [d, data] = useState<Data>(),
    [section, select] = useState("Dashboard"),
    [m, tab] = useState(""),
    [mini, toggle] = useState(false),
    [dark, theme] = useState(false),
    [person, open] = useState(0),
    [notice, msg] = useState("");
  const admin = role === "Admin",
    student = role === "Student";
  const groups: [string, typeof Menu, string][] = [
    ["Dashboard", LayoutDashboard, ""],
  ];
  function add(name: string, icon: typeof Menu, items: string) {
    groups.push([name, icon, items]);
  }
  if (admin) {
    add("My Profile", UserRound, "Admin");
    add("Students", Users, "Student Enrollment");
    add("Teachers", UserRound, "Teacher TeacherAssignment");
    add(
      "Academics",
      BookOpen,
      "Course Department Semester Class Subject TeacherAssignment",
    );
  } else {
    add("My Profile", UserRound, role);
    add(
      student ? "My Subjects" : "My Classes",
      BookOpen,
      "TeacherAssignment Class Subject",
    );
    if (!student) add("My Students", Users, "Student");
  }
  add("Attendance", CalendarCheck, "Attendance");
  add(
    student ? "Examination Schedule" : "Examinations",
    ClipboardList,
    "ExamSubject Examination",
  );
  add(student ? "Results" : "Marks Management", ChartColumn, "Marks");
  if (role !== "Teacher")
    add(
      student ? "Fee Details" : "Fees",
      Wallet,
      "StudentFee FeePayment FeeStructure",
    );
  add("Announcements", Megaphone, "Announcement");
  if (admin)
    add(
      "Reports",
      ChartColumn,
      "Student Attendance Marks FeePayment StudentFee ActivityLog",
    );
  add("Settings", Settings, "");
  const tabs = person
    ? [
        "Student",
        "Attendance",
        "Marks",
        ...(admin ? ["StudentFee", "FeePayment"] : []),
      ]
    : groups
        .find((g) => g[0] === section)![2]
        .split(" ")
        .filter(Boolean);
  async function load() {
    const result = await request("dashboard");
    if (result.email !== email || result.role !== role)
      return location.reload();
    data(result.data);
  }
  useEffect(() => {
    theme(localStorage.theme === "dark");
    const refresh = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload();
    };
    window.addEventListener("pageshow", refresh);
    load().catch((e) => msg(e.message));
    return () => window.removeEventListener("pageshow", refresh);
  }, []);
  async function auth(action: string, body: Row) {
    try {
      await request(action, body);
      location.replace("/login");
    } catch (e: any) {
      msg(e.message);
    }
  }
  return (
    <main className={"portal " + (mini ? "mini " : "") + (dark ? "dark" : "")}>
      <aside>
        <Logo />
        {groups.map(([name, Icon, items]) => (
          <button
            key={name}
            className={section === name ? "active" : ""}
            onClick={() => {
              open(0);
              select(name);
              tab(items.split(" ")[0]);
              toggle(false);
              msg("");
            }}
          >
            <Icon />
            {name}
          </button>
        ))}
        <button onClick={() => auth("logout", {})}>
          <LogOut />
          Logout
        </button>
      </aside>
      <div className="workspace">
        <header>
          <button aria-label="Menu" onClick={() => toggle(!mini)}>
            <Menu />
          </button>
          <button
            aria-label="Theme"
            className="ml-auto"
            onClick={() => {
              localStorage.theme = dark ? "light" : "dark";
              theme(!dark);
            }}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <i>{email[0].toUpperCase()}</i>
          <div>
            {role}
            <p>{email}</p>
          </div>
        </header>
        <section>
          {readOnly && (
            <p className="mb-4">Public demonstration · Changes are disabled</p>
          )}
          {notice && (
            <button role="status" className="toast" onClick={() => msg("")}>
              {notice} ×
            </button>
          )}
          <div className="heading">
            <small>
              {role === "Admin" ? "Administration" : role} workspace
            </small>
            {person !== 0 && (
              <button
                onClick={() => {
                  open(0);
                  tab("Student");
                }}
              >
                Back to list
              </button>
            )}
          </div>
          <h2>{person && d ? display(d, "Student", person) : section}</h2>
          {!d ? (
            <article className="animate-pulse h-52">
              Loading campus records…
            </article>
          ) : section === "Dashboard" ? (
            <Dashboard d={d} role={role} />
          ) : section === "My Profile" ? (
            <article className="profile">
              <i>
                <UserRound />
              </i>
              <h3>{admin ? "Administrator" : d[role][0]?.name}</h3>
              <p>{email}</p>
              <dl>
                {Object.entries(admin ? { role: "Administrator" } : d[role][0])
                  .filter(([k]) => k !== "id" && k !== "email" && k !== "name")
                  .map(([k, v]) => (
                    <div key={k}>
                      <dt>{label(k)}</dt>
                      <dd>
                        {k.endsWith("Id")
                          ? display(d, label(k), Number(v))
                          : String(v ?? "—")}
                      </dd>
                    </div>
                  ))}
              </dl>
            </article>
          ) : section === "Settings" && readOnly ? (
            <article>
              Theme preferences are saved on this device. Password changes are
              disabled for the public demo.
            </article>
          ) : section === "Settings" ? (
            <form
              className="panel max-w-md"
              onSubmit={(e) => {
                e.preventDefault();
                auth(
                  "password",
                  Object.fromEntries(new FormData(e.currentTarget)),
                );
              }}
            >
              <h3>Change password</h3>
              <label>
                Current password
                <input type="password" name="current" required />
              </label>
              <label>
                New password
                <input type="password" name="password" minLength={8} required />
              </label>
              <button className="btn mt-4">Save and sign out</button>
            </form>
          ) : (
            <>
              {tabs.length > 1 && (
                <div className="tools noprint">
                  {tabs.map((x) => (
                    <button
                      className={"btn " + (m === x ? "" : "secondary")}
                      key={x}
                      onClick={() => tab(x)}
                    >
                      {label(x)}
                    </button>
                  ))}
                </div>
              )}
              <Records
                key={section + m + person}
                m={m}
                role={role}
                d={d}
                person={person}
                readOnly={readOnly}
                open={(id) => {
                  open(id);
                  tab("Student");
                }}
                reload={async () => {
                  await load();
                  msg("Changes saved");
                  setTimeout(() => msg(""), 3000);
                }}
              />
            </>
          )}
        </section>
      </div>
    </main>
  );
}
