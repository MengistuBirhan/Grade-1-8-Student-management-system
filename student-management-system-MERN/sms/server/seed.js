require('dotenv').config();
const mongoose = require('mongoose'), bcrypt = require('bcryptjs'), M = require('./models');
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all(Object.values(M).map((m) => m.deleteMany({})));
  const pw = await bcrypt.hash('Pass@1234', 10);
  const names = [['Abebe Kebede', 'Male'], ['Tigist Alemu', 'Female'], ['Mulugeta Tadesse', 'Male'], ['Hanna Bekele', 'Female'], ['Yonas Girma', 'Male']];
  const students = await M.Student.insertMany(names.map(([fullName, gender], i) => ({ studentId: 'STU-00' + (i + 1), fullName, gender, class: i < 3 ? 'Grade 9' : 'Grade 10', section: 'A', shift: i % 2 ? 'Afternoon' : 'Morning', address: 'Dessie', parentName: 'Parent of ' + fullName.split(' ')[0], parentPhone: '09110000' + i })));
  const teacher = await M.User.create({ name: 'Ato Dawit', email: 'teacher@school.et', password: pw, role: 'teacher', subject: 'Mathematics' });
  await M.User.create([{ name: 'School Admin', email: 'admin@school.et', password: pw, role: 'admin' },
    { name: students[0].fullName, email: 'student@school.et', password: pw, role: 'student', student: students[0]._id },
    { name: 'Parent of Abebe', email: 'parent@school.et', password: pw, role: 'parent', student: students[0]._id }]);
  const subs = ['Mathematics', 'English', 'Physics', 'Amharic'];
  for (const s of students) for (const sub of subs) await new M.Grade({ student: s._id, subject: sub, year: '2018', semester: '1', test: 10 + Math.random() * 10 | 0, mid: 15 + Math.random() * 15 | 0, final: 25 + Math.random() * 25 | 0 }).save();
  await M.Book.create([{ title: 'Physics Grade 9', author: 'MoE', copies: 5, available: 5 }, { title: 'Fiter Eske Mekabir', author: 'Haddis Alemayehu', copies: 2, available: 2 }]);
  await M.Timetable.create([{ kind: 'Class', class: 'Grade 9', day: 'Monday', time: '08:00-08:45', subject: 'Mathematics', teacher: 'Ato Dawit', room: '101' }, { kind: 'Exam', class: 'Grade 9', date: '2018-02-10', time: '09:00', subject: 'Physics', room: 'Hall 1' }, { kind: 'Calendar', title: 'Timket holiday', date: '2026-01-19' }]);
  await M.Fee.create({ student: students[0]._id, type: 'Tuition', amount: 1500 });
  await M.Payroll.create({ teacher: teacher._id, month: '2026-11', amount: 9000 });
  await M.Notification.create({ title: 'Welcome', message: 'Semester 1 begins next week.', audience: 'all' });
  console.log('Seeded. Password for all demo users: Pass@1234'); process.exit();
})();
