# EduManage – Smart Education Management System

**Tanvi C P** · CodSoft Full-Stack Web Development Internship · Task 1 – Student Management System  
Repository name **CODSOFT_TASK1**

EduManage connects enrolment, class registers, exams, tuition and announcements in one campus portal. Administrators maintain records, teachers manage assigned classes and students see personal progress.

![Landing page](screenshots/home.png)

## Objectives and stack

Keep class lists consistent across teachers, help students see what is due, and give administrators a traceable record of academic and financial changes. The app uses Next.js 15, TypeScript, React 19, Tailwind CSS, Lucide, Recharts, Node.js 24, Prisma 6, PostgreSQL 18, bcrypt, Zod and signed JWT cookies.

## Run the existing Windows demo

Use Node 24 and PostgreSQL 18. From the project folder check the isolated database with `pg_isready -h 127.0.0.1 -p 55439`. If stopped, start it with the first command. If the website is already running, just visit [localhost](http://localhost:3000). Use localhost exactly because the API checks the browser origin.

```powershell
pg_ctl -D .pg -l .pg/server.log -o "-p 55439 -h 127.0.0.1" start
npm.cmd start -- -H 127.0.0.1
```

Stop a foreground app with Ctrl+C. Use `pg_ctl -D .pg stop -m fast` to stop this project's database after use. The local cluster is separate from any system PostgreSQL service. Never upload .pg, .pgpasslocal or .env.

## Fresh installation

1. Install Node 24, npm and PostgreSQL. Create an empty database owned by a dedicated login. For example, in psql as a database administrator run the following, supplying a unique password at the prompt.

```sql
CREATE ROLE edu LOGIN;
\password edu
CREATE DATABASE edumanage OWNER edu;
```

2. Run `npm ci` and copy .env.example to .env. Set DATABASE_URL to the PostgreSQL connection URL with the correct host, port and percent-encoded password. Set APP_ORIGIN to http://localhost:3000 without a trailing slash. Generate JWT_SECRET with `node -p "require('crypto').randomBytes(48).toString('hex')"` and use the output privately.
3. Run these commands in order. Seed only an empty local demo. It generates dates relative to installation and refuses existing users and requires explicit opt-in for isolated remote demos.

```sh
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run dev -- -H 127.0.0.1
```

For schema changes use `npx prisma migrate dev --name describe_change` on a development database with shadow database access. Commit migrations with the schema.

### Local demo only

| Role          | Email                 | Password    |
| ------------- | --------------------- | ----------- |
| Administrator | admin@edumanage.com   | Admin@123   |
| Teacher       | teacher@edumanage.com | Teacher@123 |
| Student       | student@edumanage.com | Student@123 |

The seed creates 1 administrator, 5 teachers, 20 students, 3 courses and 5 teaching assignments. Additional accounts share their role's demo password. Never expose a seeded instance publicly.

## Walkthrough

- In Academics create a department, course, semester, class and subject. Add a teacher and link the teacher, class and subject in Teacher Assignment. Students select a class during account creation. The class determines course and semester. Use Records on a student row for history.
- In Attendance select the assignment and From date. Use the same To date for a daily report or choose a month range. Click a student in the register to enter or edit status. Late counts as attended. The summary flags averages under 75%.
- Create an Examination with Published set to No, then create an Exam Subject with date and score limits. Teachers select the exam subject in Marks Management. Change Published to Yes to release marks. Passing is based on the raw score. Rounded percentages of 90, 80, 70 and 60 start grades A+, A, B and C. Other passing scores earn D.
- Under Fees add a Fee Structure, assign a Student Fee and record one or more Fee Payments. Amounts use whole Indian rupees. Open Receipt or Report card and select Save as PDF in the browser print dialog.
- Reports supports course and date filters where applicable. Search Student Fee for Pending or Overdue. CSV and print include all filtered pages. Announcements use UTC publication dates. Dashboard data refreshes on page load and after writes.
- Accounts with linked academic or financial history are protected from deletion by foreign keys. Set status to Inactive to retain history. Logout and password changes invalidate all sessions for that user.

## Architecture and database

Next.js Pages Router and TypeScript serve the public site and protected role routes. React components use Inter, Tailwind CSS, Lucide and Recharts. Next API routes authenticate cookies, validate input with Zod and apply access rules before Prisma queries and serializable mutations. Passwords use bcrypt. The eight-hour signed JWT is in a same-site, HTTP-only cookie, marked Secure for HTTPS. Mutations require JSON and the configured Origin.

| Directory   | Responsibility                                                                                |
| ----------- | --------------------------------------------------------------------------------------------- |
| pages       | Landing, login, server-protected role workspace and API handler                               |
| components  | Dashboard, editor, tables, reports, logo and request helper                                   |
| lib         | Database client, authentication, role filters, field metadata, validation and derived metrics |
| prisma      | Schema, migrations, seed and first admin bootstrap                                            |
| tests       | Playwright and HTTP integration tests                                                         |
| screenshots | Browser screenshots                                                                           |

User optionally links one-to-one to Student or Teacher. Department owns Course and links to Teacher. Class combines Course and Semester. Enrollment links one current class per student. TeacherAssignment links a teacher to a unique class/subject pair. Attendance is unique per assignment, student and date. Examination contains ExamSubject rows, each with one Marks row per assessed student. StudentFee connects FeeStructure to Student and has many FeePayment rows. Announcement and ActivityLog support the dashboard. See [schema](prisma/schema.prisma) for keys and indexes.

## API

Use the browser session cookie and send JSON with a matching Origin. Resource names are case-sensitive. See [field definitions](lib/fields.json) for resource names, foreign keys and payload fields.

| Method and path               | Behavior                                                                                          |
| ----------------------------- | ------------------------------------------------------------------------------------------------- |
| POST /api/login               | email and password, returns role and session cookie                                               |
| POST /api/logout              | Empty JSON object, revokes sessions                                                               |
| POST /api/password            | current and password, requires sign-in again                                                      |
| GET /api/dashboard            | Role-scoped records with calculated balances, grades and attendance for dashboards and reports    |
| GET /api/Student?q=rao&page=1 | Example resource search, 20 rows per page and total count                                         |
| POST /api/{model}             | Create with all model fields. New students and teachers require password. Student accepts classId |
| PUT /api/{model}              | Send id and complete fields                                                                       |
| DELETE /api/{model}           | Send id                                                                                           |

For example, POST /api/Attendance accepts `{"studentId":1,"assignmentId":1,"date":"2026-05-20","status":"Present"}` using IDs from the authenticated class register. Only administrators manage master data. Teachers can write Attendance and Marks for their assignments. ActivityLog is read-only. User hashes are excluded. Responses use 200 or 201 for success, 401 for missing authentication, 403 for denied access, 404 for unknown reads, 409 for conflicts and 422 for invalid data.

## Verification

Run `npm run lint`, `npm run check` and `npm run build`. Start the production build with `npm start -- -H 127.0.0.1`. Run `npm test` in another terminal with Microsoft Edge installed and the original local seed. Use an isolated demo without simultaneous edits. Tests create temporary records and remove them afterwards. Activity log entries and sequence advances remain. Tests capture screenshots in screenshots, check sign-in, mobile dashboard and attendance width at 390px, export CSV and exercise authenticated APIs including restricted writes, marks publication and partial payment.

## Screenshots

[Administrator](screenshots/admin.png) · [Teacher](screenshots/teacher.png) · [Student](screenshots/student.png)

| Area                  | Screenshots                                                                     |
| --------------------- | ------------------------------------------------------------------------------- |
| Public pages          | [Landing](screenshots/home.png) · [Login](screenshots/login.png)                |
| Records               | [Students](screenshots/students.png) · [Attendance](screenshots/attendance.png) |
| Academics and finance | [Examinations](screenshots/exams.png) · [Fees](screenshots/fees.png)            |
| Small screens         | [Student dashboard in dark mode](screenshots/mobile.png)                        |

## Test results

The local demo passed ESLint, strict TypeScript checks, the optimized production build, and the Edge integration suite. npm audit reported zero known vulnerabilities after dependency overrides. Recheck the overrides when upgrading Prisma or Next.js.

Run `node tests/student-form.cjs` against the local demo on port 3000 to exercise student creation, editing and confirmed deletion through the UI. This separate Edge test passed locally.

The suite uses browser interactions for navigation, invalid and valid login, both themes, search, status filtering, pagination, PDF rendering, CSV download and logout. It also exercises authenticated JSON endpoints for temporary student, teacher, course, subject, assignment, announcement, attendance, exam, marks and payment records. It checks rejected writes, duplicate attendance, publication visibility and the student's balance. Screenshots use fictional local seed data. Mobile and tablet checks use resized Edge viewports, not physical devices.

## GitHub and deployment

[CODSOFT_TASK1](https://github.com/tanvipoojary80/CODSOFT_TASK1) · Developed by Tanvi C P

The free Neon portfolio database has been migrated and seeded. All three logins were tested against Neon through a local production build. The administrator saw 20 students, the assigned teacher saw seven and the student saw only her own profile. Public demo mode blocked changes. For this existing database, begin at step 3.

### Read-only Vercel portfolio demo

1. Create a separate Neon project and an empty database named edumanage_demo. Never connect this demo to real student records. Keep both connection strings private and require TLS.
2. In a private terminal set DATABASE_URL to the direct connection string, READ_ONLY_DEMO to true, and SEED_DEMO_HOST to the exact direct database hostname. Run npx prisma migrate deploy and node prisma/seed.js once. Remove SEED_DEMO_HOST afterwards. Do not copy local database files or session keys.
3. Import the GitHub repository into Vercel as a Next.js project. Set the Node version to 24, install with npm ci and build with npm run build. Set production DATABASE_URL to the pooled Neon connection, READ_ONLY_DEMO=true, JWT_SECRET to a newly generated random value and APP_ORIGIN to the exact HTTPS project origin without trailing slash. If the domain changes, update APP_ORIGIN and redeploy. Keep preview environments separate.
4. Sign in at /login with each fictional role. Confirm the public demonstration banner, hidden editing controls and blocked API writes. Verify the HTTPS cookie and sign out. Public demo logout invalidates other sessions for that account.

### Private production instance

Use a separate empty database and unique secrets. Omit READ_ONLY_DEMO and skip the seed. Run npx prisma migrate deploy, then supply ADMIN_EMAIL and ADMIN_PASSWORD (14 characters minimum, 72 bytes maximum) via a temporary secure environment and run node prisma/admin.js once. Remove those bootstrap variables. Configure backups, monitoring and shared rate limits. Login throttling in this project is per server instance.

### Scope

Each student has a single current class. Reassignment may affect historical result visibility. The server filters a campus snapshot before responding. Large deployments should move filtering and aggregation into database queries. Payments are manual ledger records. PDF output uses browser printing. There is no password recovery service. The public demo setting blocks data edits and password changes while preserving login and logout.
