const { Schema, model, Types } = require('mongoose');
const ref = (m) => ({ type: Schema.Types.ObjectId, ref: m });
const opt = { timestamps: true };

const User = model('User', new Schema({
  name: { type: String, required: true }, email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'teacher', 'student', 'parent'], default: 'student' },
  phone: String, subject: String, student: ref('Student'), active: { type: Boolean, default: true },
}, opt));

const Student = model('Student', new Schema({
  studentId: { type: String, required: true, unique: true }, fullName: { type: String, required: true },
  gender: { type: String, enum: ['Male', 'Female'] }, birthDate: Date, address: String,
  shift: { type: String, enum: ['Morning', 'Afternoon'], default: 'Morning' },
  photo: String, class: String, section: String, parentName: String, parentPhone: String,
  history: [{ year: String, class: String, result: String }],
}, opt));

const gradeSchema = new Schema({
  student: { ...ref('Student'), required: true }, subject: { type: String, required: true },
  year: { type: String, required: true }, semester: { type: String, required: true },
  test: { type: Number, default: 0, min: 0, max: 20 }, mid: { type: Number, default: 0, min: 0, max: 30 },
  final: { type: Number, default: 0, min: 0, max: 50 }, creditHour: { type: Number, default: 3 }, total: Number,
}, opt);
gradeSchema.pre('save', function (n) { this.total = (this.test || 0) + (this.mid || 0) + (this.final || 0); n(); });
const Grade = model('Grade', gradeSchema);

const Attendance = model('Attendance', new Schema({
  student: ref('Student'), date: { type: String, required: true }, class: String,
  status: { type: String, enum: ['Present', 'Absent', 'Late'], default: 'Present' },
}, opt).index({ student: 1, date: 1 }, { unique: true }));

const feeSchema = new Schema({
  student: { ...ref('Student'), required: true }, type: { type: String, default: 'Tuition' },
  amount: { type: Number, required: true }, paidDate: { type: Date, default: Date.now },
  method: { type: String, default: 'Cash' }, receiptNo: String,
}, opt);
feeSchema.pre('save', function (n) { if (!this.receiptNo) this.receiptNo = 'RC-' + Date.now().toString().slice(-8); n(); });
const Fee = model('Fee', feeSchema);

const Payroll = model('Payroll', new Schema({
  teacher: { ...ref('User'), required: true }, month: { type: String, required: true },
  amount: { type: Number, required: true }, status: { type: String, enum: ['Pending', 'Paid'], default: 'Pending' },
}, opt));

const Timetable = model('Timetable', new Schema({
  kind: { type: String, enum: ['Class', 'Exam', 'Calendar'], default: 'Class' }, title: String,
  class: String, day: String, date: String, time: String, subject: String, teacher: String, room: String,
}, opt));

const Book = model('Book', new Schema({
  title: { type: String, required: true }, author: String, isbn: String,
  copies: { type: Number, default: 1 }, available: { type: Number, default: 1 },
}, opt));

const Loan = model('Loan', new Schema({
  book: { ...ref('Book'), required: true }, student: { ...ref('Student'), required: true },
  issuedAt: { type: Date, default: Date.now }, dueDate: Date, returnedAt: Date,
}, opt));

const Notification = model('Notification', new Schema({
  title: { type: String, required: true }, message: String,
  audience: { type: String, enum: ['all', 'teacher', 'student', 'parent'], default: 'all' },
  student: ref('Student'), from: ref('User'),
}, opt));

module.exports = { User, Student, Grade, Attendance, Fee, Payroll, Timetable, Book, Loan, Notification };
