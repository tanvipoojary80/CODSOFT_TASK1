# EduManage demonstration

## 0:00–0:20 | Introduction

Hello, I’m Tanvi C P. For Task 1 of my CodSoft Full-Stack Web Development Internship, I built EduManage, a student management system. I’ll show how a single class record connects what an administrator, a teacher and a student see.

## 0:20–0:40 | Architecture

Show the landing page and open Log in.

I used Next.js with TypeScript, Node.js API routes, PostgreSQL and Prisma. Tailwind CSS styles the interface and Recharts displays the trends. Each request checks the signed session and the user’s role on the server.

## 0:40–1:25 | Administrator

Open the admin dashboard, then Students. Search for Aditi Nair and open Records.

These totals come from the database. I can find a student, check her class and view attendance, marks and fees in one place. A partial payment changes the outstanding balance. Under Fee Payment I can open a printable receipt.

Switch to Reports, demonstrate a course filter and download the CSV. Sign out.

## 1:25–2:00 | Teacher

Sign in as the demo teacher. Open Attendance and choose the assigned subject.

My register contains only students in my assigned class. I can update an existing entry without creating a duplicate. In Marks Management, the system rejects scores above the exam maximum. The administrator controls when students see the results.

Sign out.

## 2:00–2:35 | Student

Open the student dashboard, Results and Fee Details.

Here I see my own subjects, attendance and upcoming exams. My published report card includes grades and pass status. I can save it as a PDF or check payment history. I can also switch to dark mode and use the portal on a phone.

## 2:35–2:45 | Conclusion

Building EduManage helped me connect database design, role-based authorization and browser testing in one project. Thank you for watching.
