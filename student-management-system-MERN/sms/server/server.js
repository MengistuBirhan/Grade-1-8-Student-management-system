require('dotenv').config();
const express = require('express'), cors = require('cors'), mongoose = require('mongoose'), bcrypt = require('bcryptjs');
const M = require('./models'), crud = require('./crud'), { sign, protect, allow } = require('./auth');
const path = require('path'), fs = require('fs'), crypto = require('crypto'), multer = require('multer');
const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || '*' })); app.use(express.json());

// ---- Student profile photos (stored on disk in server/uploads/students)
const PHOTO_DIR = path.join(__dirname, 'uploads', 'students');
fs.mkdirSync(PHOTO_DIR, { recursive: true });
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const upload = multer({
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  storage: multer.diskStorage({
    destination: PHOTO_DIR,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(12).toString('hex') + (EXT[file.mimetype] || '')), // random name: URLs can't be guessed
  }),
  fileFilter: (req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new Error('Only JPG, PNG or WEBP images are allowed'))),
});
const removePhotoFile = (url) => { if (url && url.startsWith('/uploads/students/')) fs.unlink(path.join(PHOTO_DIR, path.basename(url)), () => {}); };

app.post('/api/auth/login', async (req, res) => {
  const u = await M.User.findOne({ email: (req.body.email || '').toLowerCase() }).select('+password');
  if (!u || !u.active || !(await bcrypt.compare(req.body.password || '', u.password)))
    return res.status(400).json({ message: 'Wrong email or password' });
  u.password = undefined; res.json({ token: sign(u), user: u });
});
app.get('/api/auth/me', protect, (req, res) => res.json(req.user));

// Users (admin creates teachers, parents, students' logins)
const users = crud(M.User, { read: ['admin', 'teacher'], write: ['admin'], populate: 'student', pre: async (r) => ({ ...r.body, password: await bcrypt.hash(r.body.password || 'Pass@1234', 10) }) });
app.use('/api/users', users);

app.post('/api/students/:id/photo', protect, allow('admin'), upload.single('photo'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Please choose an image' });
  const s = await M.Student.findById(req.params.id);
  if (!s) { fs.unlink(req.file.path, () => {}); return res.status(404).json({ message: 'Student not found' }); }
  removePhotoFile(s.photo); s.photo = '/uploads/students/' + req.file.filename; await s.save(); res.json(s);
});
app.delete('/api/students/:id/photo', protect, allow('admin'), async (req, res) => {
  const s = await M.Student.findById(req.params.id); if (!s) return res.status(404).json({ message: 'Student not found' });
  removePhotoFile(s.photo); s.photo = undefined; await s.save(); res.json(s);
});
app.use('/api/students', crud(M.Student, { read: ['admin', 'teacher', 'student', 'parent'], write: ['admin'], scope: '_id', sort: 'fullName' }));
// students/parents: only their own student record
app.get('/api/me/student', protect, async (req, res) => res.json(req.user.student ? await M.Student.findById(req.user.student) : null));
app.use('/api/grades', crud(M.Grade, { write: ['admin', 'teacher'], scope: 'student', populate: 'student' }));
app.use('/api/fees', crud(M.Fee, { read: ['admin', 'student', 'parent'], write: ['admin'], scope: 'student', populate: 'student' }));
app.use('/api/payroll', crud(M.Payroll, { read: ['admin'], write: ['admin'], populate: 'teacher' }));
app.use('/api/timetable', crud(M.Timetable, { write: ['admin'], sort: 'day' }));
app.use('/api/books', crud(M.Book, { write: ['admin'], sort: 'title' }));
app.use('/api/loans', crud(M.Loan, { write: ['admin'], scope: 'student', populate: 'book student' }));
app.get('/api/notifications', protect, async (req, res) => {
  const r = req.user.role;
  const f = ['admin', 'teacher'].includes(r) ? {} : { audience: { $in: ['all', r] }, $or: [{ student: null }, { student: req.user.student }] };
  res.json(await M.Notification.find(f).populate('student').sort('-createdAt').limit(200));
});
app.use('/api/notifications', crud(M.Notification, { write: ['admin', 'teacher'], populate: 'student' }));

// Library return
app.post('/api/loans/:id/return', protect, allow('admin'), async (req, res) => {
  const l = await M.Loan.findById(req.params.id); if (!l || l.returnedAt) return res.status(400).json({ message: 'Already returned' });
  l.returnedAt = new Date(); await l.save(); await M.Book.findByIdAndUpdate(l.book, { $inc: { available: 1 } }); res.json(l);
});
app.post('/api/loans/issue', protect, allow('admin'), async (req, res) => {
  const b = await M.Book.findById(req.body.book); if (!b || b.available < 1) return res.status(400).json({ message: 'No copy available' });
  b.available -= 1; await b.save();
  const due = new Date(Date.now() + 14 * 864e5);
  res.status(201).json(await M.Loan.create({ book: b._id, student: req.body.student, dueDate: due }));
});

// Attendance: list roster for a class+date, and bulk save (+ notify on absence)
app.get('/api/attendance', protect, async (req, res) => {
  const f = {}; if (req.query.date) f.date = req.query.date; if (req.query.class) f.class = req.query.class;
  if (['student', 'parent'].includes(req.user.role)) f.student = req.user.student || new mongoose.Types.ObjectId();
  res.json(await M.Attendance.find(f).populate('student'));
});
app.post('/api/attendance/bulk', protect, allow('admin', 'teacher'), async (req, res) => {
  const { date, class: cls, records } = req.body;
  for (const r of records) {
    await M.Attendance.findOneAndUpdate({ student: r.student, date }, { status: r.status, class: cls }, { upsert: true });
    if (r.status === 'Absent') {
      const s = await M.Student.findById(r.student);
      const exists = await M.Notification.findOne({ student: r.student, title: 'Absent ' + date });
      if (s && !exists) await M.Notification.create({ title: 'Absent ' + date, message: `${s.fullName} was absent on ${date}.`, audience: 'parent', student: s._id, from: req.user._id });
    }
  }
  res.json({ saved: records.length });
});

// Grade scale, GPA/CGPA and Report Card
const pt = (t) => (t >= 90 ? ['A+', 4] : t >= 85 ? ['A', 4] : t >= 80 ? ['A-', 3.75] : t >= 75 ? ['B+', 3.5] : t >= 70 ? ['B', 3] : t >= 65 ? ['B-', 2.75] : t >= 60 ? ['C+', 2.5] : t >= 50 ? ['C', 2] : t >= 40 ? ['D', 1] : ['F', 0]);
const gpa = (gs) => { const c = gs.reduce((a, g) => a + g.creditHour, 0); return c ? +(gs.reduce((a, g) => a + pt(g.total)[1] * g.creditHour, 0) / c).toFixed(2) : 0; };
app.get('/api/reports/:studentId', protect, async (req, res) => {
  if (['student', 'parent'].includes(req.user.role) && String(req.user.student) !== req.params.studentId) return res.status(403).json({ message: 'Not allowed' });
  const { year, semester } = req.query;
  const student = await M.Student.findById(req.params.studentId);
  const all = await M.Grade.find({ student: student._id });
  const cur = all.filter((g) => g.year === year && g.semester === semester);
  const att = await M.Attendance.find({ student: student._id });
  const rows = cur.map((g) => ({ subject: g.subject, test: g.test, mid: g.mid, final: g.final, total: g.total, creditHour: g.creditHour, letter: pt(g.total)[0] }));
  const avg = cur.length ? +(cur.reduce((a, g) => a + g.total, 0) / cur.length).toFixed(1) : 0;
  res.json({ student, year, semester, rows, average: avg, gpa: gpa(cur), cgpa: gpa(all),
    attendance: { present: att.filter((a) => a.status === 'Present').length, late: att.filter((a) => a.status === 'Late').length, absent: att.filter((a) => a.status === 'Absent').length } });
});

// School-wide report: class summary + student ranking
app.get('/api/school-report', protect, allow('admin', 'teacher'), async (req, res) => {
  const { year, semester } = req.query; const id = (x) => String(x);
  const [students, grades, att, fees] = await Promise.all([M.Student.find(), M.Grade.find({ year, semester }), M.Attendance.find(), M.Fee.find()]);
  const rows = students.map((s) => {
    const g = grades.filter((x) => id(x.student) === id(s._id)), a = att.filter((x) => id(x.student) === id(s._id));
    const avg = g.length ? +(g.reduce((t, x) => t + x.total, 0) / g.length).toFixed(1) : null;
    return { _id: s._id, studentId: s.studentId, fullName: s.fullName, class: s.class || '-', average: avg, gpa: gpa(g), absent: a.filter((x) => x.status === 'Absent').length, days: a.length,
      paid: fees.filter((x) => id(x.student) === id(s._id)).reduce((t, x) => t + x.amount, 0) };
  });
  const cl = {};
  rows.forEach((r) => { const c = (cl[r.class] ??= { class: r.class, students: 0, graded: 0, sum: 0, passed: 0, absent: 0, days: 0, paid: 0 });
    c.students++; c.paid += r.paid; c.absent += r.absent; c.days += r.days;
    if (r.average !== null) { c.graded++; c.sum += r.average; if (r.average >= 50) c.passed++; } });
  const classes = Object.values(cl).sort((a, b) => a.class.localeCompare(b.class)).map((c) => ({ class: c.class, students: c.students, average: c.graded ? +(c.sum / c.graded).toFixed(1) : null,
    passRate: c.graded ? Math.round((c.passed / c.graded) * 100) : null, attendanceRate: c.days ? Math.round(((c.days - c.absent) / c.days) * 100) : null, feesCollected: c.paid }));
  const ranking = rows.filter((r) => r.average !== null).sort((a, b) => b.average - a.average).map((r, i) => ({ ...r, rank: i + 1 }));
  res.json({ year, semester, classes, ranking });
});

// Dashboard
app.get('/api/dashboard', protect, allow('admin', 'teacher'), async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const [students, teachers, books, att, fees] = await Promise.all([M.Student.countDocuments(), M.User.countDocuments({ role: 'teacher' }), M.Book.countDocuments(),
    M.Attendance.find({ date: today }), M.Fee.aggregate([{ $group: { _id: null, t: { $sum: '$amount' } } }])]);
  const byClass = await M.Student.aggregate([{ $group: { _id: '$class', n: { $sum: 1 } } }, { $sort: { _id: 1 } }]);
  res.json({ students, teachers, books, feesTotal: fees[0]?.t || 0, byClass,
    today: { present: att.filter((a) => a.status === 'Present').length, absent: att.filter((a) => a.status === 'Absent').length, late: att.filter((a) => a.status === 'Late').length } });
});

app.use((e, req, res, next) => res.status(400).json({ message: e.code === 'LIMIT_FILE_SIZE' ? 'Image is too large (max 2 MB)' : e.code === 11000 ? 'This record already exists' : e.message }));
mongoose.connect(process.env.MONGO_URI).then(() => app.listen(process.env.PORT || 5000, () => console.log('API ready on port ' + (process.env.PORT || 5000)))).catch((e) => console.error('MongoDB connection failed:', e.message));
