const { PrismaClient } = require("@prisma/client"),
  bcrypt = require("bcrypt"),
  db = new PrismaClient();
const date = (d) =>
  new Date(Date.now() + 86400000 * d).toISOString().slice(0, 10);
async function seed() {
  if (
    (!["localhost", "127.0.0.1"].includes(
      new URL(process.env.DATABASE_URL).hostname,
    ) &&
      !(
        process.env.READ_ONLY_DEMO === "true" &&
        process.env.SEED_DEMO_HOST ===
          new URL(process.env.DATABASE_URL).hostname &&
        new URL(process.env.DATABASE_URL).pathname === "/edumanage_demo"
      )) ||
    (await db.user.count())
  )
    throw Error(
      "Use an empty local database or an explicitly authorized read-only demo database",
    );
  const hashes = Object.fromEntries(
    await Promise.all(
      ["Admin", "Teacher", "Student"].map(async (r) => [
        r,
        await bcrypt.hash(r + "@123", 12),
      ]),
    ),
  );
  await db.$transaction(
    async (t) => {
      const add = (model, data) => t[model].create({ data });
      await add("user", {
        email: "admin@edumanage.com",
        role: "Admin",
        hash: hashes.Admin,
      });
      const semester = await add("semester", { name: "Semester 1" });
      const fee = await add("feeStructure", {
        name: "Semester tuition",
        amount: 45000,
      });
      const exams = await Promise.all(
        ["Midterm", "Final"].map((name, i) =>
          add("examination", { name, published: i ? "No" : "Yes" }),
        ),
      );
      const classes = [],
        assignments = [];
      for (const name of ["Computer Science", "Commerce", "Design"]) {
        const department = await add("department", { name });
        const course = await add("course", {
          name,
          departmentId: department.id,
        });
        classes.push(
          await add("class", {
            name: name + " A",
            semesterId: semester.id,
            courseId: course.id,
          }),
        );
      }
      for (const [i, name] of [
        "Ananya Rao",
        "Arjun Shah",
        "Sara Thomas",
        "Kabir Singh",
        "Meera Das",
      ].entries()) {
        const email = "teacher" + (i || "") + "@edumanage.com",
          specialization = [
            "Data Structures",
            "Accounting",
            "Typography",
            "Databases",
            "Economics",
          ][i];
        const subject = await add("subject", { name: specialization });
        const c = classes[i % 3];
        const teacher = await add("teacher", {
          code: "T10" + i,
          name,
          email,
          phone: "987654321" + i,
          departmentId:
            c.departmentId ||
            (await t.course.findUnique({ where: { id: c.courseId } }))
              .departmentId,
          qualification: "PhD",
          specialization,
          joiningDate: date(-600),
          status: "Active",
          relatedUser: {
            create: { email, role: "Teacher", hash: hashes.Teacher },
          },
        });
        const a = await add("teacherAssignment", {
          classId: c.id,
          subjectId: subject.id,
          teacherId: teacher.id,
        });
        for (const e of exams) {
          const x = await add("examSubject", {
            assignmentId: a.id,
            examinationId: e.id,
            date: date(e.published === "Yes" ? -20 + i : 7 + i),
            maximum: 100,
            passing: 40,
          });
          if (e.published === "Yes") assignments.push({ ...a, x });
        }
      }
      const attendance = [];
      for (const [
        i,
        name,
      ] of "Aditi Nair|Rohan Gupta|Diya Sharma|Neil Roy|Zara Khan|Ishaan Patel|Riya Jain|Dev Kumar|Anika Verma|Aryan Bhat|Neha Joshi|Om Rao|Maya Sen|Vikram Sinha|Aisha Ali|Sai Reddy|Ira Paul|Kunal Bose|Nina George|Tara Kapoor"
        .split("|")
        .entries()) {
        const email = "student" + (i || "") + "@edumanage.com",
          classId = classes[i % 3].id;
        const { id: studentId } = await add("student", {
          code: "S" + (1001 + i),
          name,
          email,
          phone: String(9876543100 + i),
          birthDate: date(-7000 - i * 12),
          gender: i % 2 ? "Male" : "Female",
          address: 10 + i + " Lake Road, Bengaluru",
          guardian: "R. " + name.split(" ")[1],
          guardianPhone: String(9876500100 + i),
          admissionDate: date(-30 - i * 8),
          status: "Active",
          relatedUser: {
            create: { email, role: "Student", hash: hashes.Student },
          },
          relatedEnrollment: { create: { classId } },
        });
        const bill = await add("studentFee", {
          studentId,
          feeStructureId: fee.id,
          dueDate: date(i % 2 ? 14 : -3),
        });
        if (i % 5 !== 4)
          await add("feePayment", {
            studentFeeId: bill.id,
            amount: i % 3 ? 45000 : 25000,
            date: date(-i * 6),
          });
        for (const a of assignments.filter((a) => a.classId === classId)) {
          await add("marks", {
            examSubjectId: a.x.id,
            studentId,
            score: 55 + ((i * 7 + a.id * 13) % 45),
            remarks: "Keep practising",
          });
          for (let j = 0; j < 28; j++)
            attendance.push({
              assignmentId: a.id,
              studentId,
              date: date(-j),
              status:
                (i + j + a.id) % (i === 6 ? 3 : 7) === 0
                  ? "Absent"
                  : j % 11
                    ? "Present"
                    : "Late",
            });
        }
      }
      await t.attendance.createMany({ data: attendance });
      for (const [title, message] of [
        [
          "Library hours extended",
          "Study spaces will stay open until 8 pm during finals.",
        ],
        [
          "Campus design week",
          "Submit your portfolios to the design department by Friday.",
        ],
      ])
        await add("announcement", {
          title,
          message,
          date: date(-1),
          audience: "All",
          priority: "Normal",
        });
      await add("activityLog", {
        date: date(0),
        name: "Semester records imported",
      });
    },
    { timeout: 60000 },
  );
}
seed().finally(() => db.$disconnect());
