const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.APP_ORIGIN;
assert.equal(new URL(base).hostname, "localhost");
async function run() {
  const browser = await chromium.launch({ channel: "msedge" });
  const pages = {},
    errors = [],
    api = {},
    clean = [];
  try {
    for (const role of ["Admin", "Teacher", "Student"]) {
      const page = await browser.newPage({
        viewport: { width: 1440, height: 900 },
      });
      pages[role] = page;
      page.setDefaultTimeout(20000);
      page.on("pageerror", (e) => errors.push(e.message));
      if (role === "Admin") {
        await page.goto(base);
        await page.screenshot({ path: "screenshots/home.png" });
      }
      await page.goto(base + "/login");
      if (role === "Admin") {
        await page.waitForLoadState("networkidle");
        await page.screenshot({ path: "screenshots/login.png" });
        assert.equal(
          (await page.request.get(base + "/api/dashboard")).status(),
          401,
        );
        await page.fill("[name=email]", "admin@edumanage.com");
        await page.fill("[name=password]", "Invalid123");
        await page.locator("form .btn").click();
        await page.getByText(/Invalid credentials/).waitFor();
      }
      const slug = role.toLowerCase();
      await page.locator("[name=email]").fill(slug + "@edumanage.com");
      await page.locator("[name=password]").fill(role + "@123");
      await page.waitForLoadState("networkidle");
      await page.getByText("Sign in", { exact: true }).click();
      await page.waitForURL(base + "/" + slug);
      await page.getByText(/Welcome back/).waitFor();
      await page.waitForTimeout(1100);
      await page.screenshot({ path: "screenshots/" + slug + ".png" });
      if (role === "Admin") {
        for (const [title, file] of Object.entries({
          Students: "students",
          Attendance: "attendance",
          Examinations: "exams",
          Fees: "fees",
        })) {
          await page.locator("aside").getByText(title, { exact: true }).click();
          await page.locator("table").waitFor();
          await page.waitForTimeout(500);
          await page.screenshot({ path: "screenshots/" + file + ".png" });
          if (title === "Students") {
            await page.getByText("Next", { exact: true }).click();
            await page.getByText("Previous", { exact: true }).click();
            await page.getByLabel("Search", { exact: true }).fill("Aditi Nair");
            assert.equal(await page.locator("tbody tr:visible").count(), 1);
            await page
              .getByLabel("Status", { exact: true })
              .selectOption("Active");
            assert.equal(await page.locator("tbody tr:visible").count(), 1);
            await page.getByText("Reset filters").click();
            assert.equal(await page.locator("tbody tr:visible").count(), 10);
          }
          if (title === "Fees") {
            await page
              .getByRole("button", { name: "Fee Payment", exact: true })
              .click();
            await page.getByText("Receipt", { exact: true }).first().click();
            await page.emulateMedia({ media: "print" });
            assert(await page.locator(".receipt h2").first().isVisible());
            assert((await page.pdf()).length > 1000);
            await page.emulateMedia({ media: "screen" });
            await page.getByText("Close", { exact: true }).click();
          }
        }
        await page.locator("aside").getByText("Reports").click();
        const exportFile = page.waitForEvent("download");
        await page.getByText("CSV", { exact: true }).click();
        assert.match((await exportFile).suggestedFilename(), /Student.csv/);
        await page.locator("aside").getByText("Dashboard").click();
      }
      for (const button of await page.locator("aside button").all()) {
        if ((await button.innerText()).trim() === "Logout") continue;
        await button.click();
        await page.locator(".workspace h2").first().waitFor();
      }
      await page.locator("aside").getByText("Dashboard").click();
      await page.getByLabel("Theme").click();
      await page.locator(".portal.dark").waitFor();
      await page.setViewportSize({ width: 820, height: 1000 });
      await page.waitForFunction(
        () => document.documentElement.scrollWidth <= 820,
      );
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForFunction(
        () => document.documentElement.scrollWidth <= 390,
      );
      await page.waitForTimeout(650);
      if (role === "Student")
        await page.screenshot({ path: "screenshots/mobile.png" });
      await page.getByLabel("Theme").click();
      await page.locator(".portal:not(.dark)").waitFor();
      await page.getByLabel("Menu", { exact: true }).click();
      await page
        .locator("aside")
        .getByText("Attendance", { exact: true })
        .click();
      await page.locator("table").waitFor();
      await page.waitForFunction(
        () => document.documentElement.scrollWidth <= 390,
      );
      api[role] = async (
        m = "dashboard",
        data,
        method = data ? "POST" : "GET",
        status = method === "POST" ? 201 : 200,
      ) => {
        const res = await page.request.fetch(base + "/api/" + m, {
          method,
          data,
          headers: { Origin: base, "Content-Type": "application/json" },
        });
        const json = await res.json();
        assert.equal(
          res.status(),
          status,
          role + " " + m + " " + JSON.stringify(json).slice(0, 100),
        );
        return json.data || json;
      };
      console.log(role, "login, dashboard and mobile attendance OK");
    }
    const { Admin: a, Teacher: t, Student: s } = api;
    const d = await a(),
      teacher = await t(),
      student = await s();
    assert.equal(student.Student.length, 1);
    assert.equal(teacher.FeePayment.length, 0);
    assert.equal(d.Student.length, 20);
    assert.equal(d.Teacher.length, 5);
    await s("Student", {}, "POST", 403);
    await t("FeePayment", {}, "POST", 403);
    const stamp = Date.now(),
      learner = student.Student[0],
      assignment = teacher.TeacherAssignment[0];
    async function add(m, r, user = a) {
      const { id } = await user(m, r);
      assert.ok(id);
      const row = (await a())[m].find((x) => x.id === id);
      assert.ok(row);
      clean.unshift(() => a(m, { id: row.id }, "DELETE"));
      return row;
    }
    const temp = await add("Student", {
      ...learner,
      email: stamp + "@example.org",
      password: "LocalTest123",
      code: "TEST" + stamp,
    });
    await a("Student", { ...temp, name: "Updated student" }, "PUT");
    assert.equal((await a()).Student[0].name, "Updated student");
    const course = await add("Course", {
      name: "Test " + stamp,
      departmentId: d.Department[0].id,
    });
    await a("Course", { ...course, name: "Course " + stamp }, "PUT");
    const staff = await add("Teacher", {
      ...d.Teacher[0],
      code: "TEST" + stamp,
      email: "teacher" + stamp + "@example.org",
      password: "LocalTest123",
    });
    const note = await add("Announcement", {
      title: "Test " + stamp,
      message: "Teachers",
      priority: "High",
      audience: "Teachers",
      date: "2020-03-01",
    });
    assert((await t()).Announcement.some((r) => r.id === note.id));
    assert(!(await s()).Announcement.some((r) => r.id === note.id));
    await a("Announcement", { ...note, audience: "Students" }, "PUT");
    assert((await s()).Announcement.some((r) => r.id === note.id));
    assert(
      teacher.Student.every((r) =>
        teacher.TeacherAssignment.some((x) => r.classId === x.classId),
      ),
    );
    assert(student.Marks.every((r) => r.studentId === learner.id));
    assert(student.StudentFee.every((r) => r.studentId === learner.id));
    const subject = await add("Subject", { name: "Test " + stamp });
    await a("Subject", { ...subject, name: "Updated " + stamp }, "PUT");
    await add("TeacherAssignment", {
      ...assignment,
      teacherId: staff.id,
      subjectId: subject.id,
    });
    const record = await add(
      "Attendance",
      {
        assignmentId: assignment.id,
        studentId: learner.id,
        date: "2020-01-02",
        status: "Late",
      },
      t,
    );
    await t("Attendance", { ...record, status: "Present" }, "PUT");
    assert(
      (await s()).Attendance.some(
        (r) => r.id === record.id && r.status === "Present",
      ),
    );
    await t("Attendance", { ...record, id: undefined }, "POST", 409);
    await t(
      "Attendance",
      {
        ...record,
        assignmentId: d.TeacherAssignment.find(
          (x) => x.teacherId !== assignment.teacherId,
        ).id,
      },
      "POST",
      403,
    );
    const exam = await add("Examination", {
      name: "Test " + stamp,
      published: "No",
    });
    const x = await add("ExamSubject", {
      examinationId: exam.id,
      assignmentId: assignment.id,
      date: "2026-01-01",
      maximum: 50,
      passing: 20,
    });
    const score = {
      examSubjectId: x.id,
      studentId: learner.id,
      score: 51,
      remarks: "Check",
    };
    await t("Marks", score, "POST", 422);
    await add("Marks", { ...score, score: 45 }, t);
    assert(!(await s()).Marks.some((r) => r.examSubjectId === x.id));
    await a("Examination", { ...exam, published: "Yes" }, "PUT");
    assert(
      (await s()).Marks.some(
        (r) => r.examSubjectId === x.id && r.percent === 90,
      ),
    );
    const bill = student.StudentFee[0];
    await add("FeePayment", {
      studentFeeId: bill.id,
      date: "2026-01-01",
      amount: 10,
    });
    assert.equal((await s()).StudentFee[0].pending, bill.pending - 10);
    console.log(
      "CRUD, assignments, attendance, publication, fees, CSV and authorization OK",
    );
  } finally {
    try {
      for (const f of clean) await f().catch((e) => errors.push(e.message));
      for (const page of Object.values(pages)) {
        if (await page.locator("aside").count()) {
          await page.setViewportSize({ width: 1280, height: 900 });
          await page.locator("aside").getByText("Logout").click();
          await page.waitForURL(base + "/login");
          assert.equal(
            (await page.request.get(base + "/api/dashboard")).status(),
            401,
          );
        }
      }
      assert.deepEqual(errors, []);
      console.log(
        "Navigation, screenshots, receipts, filters, role scope, cleanup and logout OK",
      );
    } finally {
      await browser.close();
    }
  }
}
run();
