# EduManage | Internship submission

|Field|Details|
|---|---|
|Student Name|Tanvi C P|
|Internship|CodSoft Full-Stack Web Development|
|Task Number|1 – Student Management System|
|Project Name|EduManage|
|GitHub Repository Link|[CODSOFT_TASK1](https://github.com/tanvipoojary80/CODSOFT_TASK1)|
|Live Deployment Link|Pending Vercel sign-in|

## Project description

EduManage connects campus administration with teaching and student self-service. A shared PostgreSQL database supports separate permissions for each role.

## Technology stack

Next.js 15, TypeScript, React, Node.js API routes, PostgreSQL, Prisma, Tailwind CSS, Lucide, Recharts, Zod, bcrypt, JWT and Playwright.

## Key features

- Manage accounts, enrolment, courses, classes and teacher assignments.
- Mark attendance, validate scores and release results.
- Track partial payments and print receipts and report cards.
- Publish targeted announcements, filter reports and export CSV files.

## Local demo accounts

|Role|Email|Password|
|---|---|---|
|Administrator|admin@edumanage.com|Admin@123|
|Teacher|teacher@edumanage.com|Teacher@123|
|Student|student@edumanage.com|Student@123|

## Testing results

ESLint, TypeScript, production build, migration status and Edge integration tests passed locally. The tests cover login and logout, permissions, record changes, attendance, exam publication, payments, announcements, CSV export, receipt rendering, navigation and theme changes. A temporary local server connected to Neon returned 20, 7 and 1 visible students for the demo administrator, teacher and student respectively. The read-only setting rejected edits. See [screenshots](screenshots) and [setup instructions](README.md).

## Limitations

The Neon demo database is migrated and seeded. Vercel hosting is pending. Mobile checks use browser emulation. Students have one current class. Payments are recorded manually and PDF output uses browser print. Larger deployments would need server-side report aggregation.
