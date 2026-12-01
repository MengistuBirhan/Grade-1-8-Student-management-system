# Student Management System (MERN) — የተማሪ ማስተዳደሪያ ሲስተም

## Run (2 terminals)
1. MongoDB must be running (local `mongodb://127.0.0.1:27017` or Atlas).
2. Server:  cd server && cp .env.example .env && npm install && npm run seed && npm run dev   (port 5000)
3. Client:  cd client && npm install && npm run dev   (port 5173)

Demo logins (after seed), password `Pass@1234`:
admin@school.et | teacher@school.et | student@school.et | parent@school.et

## Modules
Users & roles (JWT + bcrypt) · Students (SIS, class/section/shift, history) · Grades + GPA/CGPA + printable Report Card
· Attendance (bulk mark + auto parent notification) · Fees & Receipts · Teacher Payroll · Timetable/Exams/Calendar
· Library (books, issue/return) · School Report (class summary, ranking) · Excel/CSV export on every table · Notifications · Dashboard · Amharic/English switch

## Student profile photos
Admin: Students page → "Upload photo" on a row (JPG/PNG/WEBP, max 2 MB). Files are saved in `server/uploads/students` (served at `/uploads/...`); the photo shows in the Students table, Report Card and the student's dashboard. Run `npm install` in `server` again (adds `multer`). Back up `server/uploads` when you deploy.
