// key: { en, am }  — add more keys here to translate more of the UI
const d = (en, am) => ({ en, am });
export const dict = {
  dashboard: d('Dashboard', 'ዳሽቦርድ'), students: d('Students', 'ተማሪዎች'), users: d('Users & Roles', 'ተጠቃሚዎች'),
  grades: d('Grades', 'ውጤት'), report: d('Report Card', 'የውጤት ካርድ'), attendance: d('Attendance', 'መገኘት'),
  fees: d('Fees', 'ክፍያ'), payroll: d('Payroll', 'የመምህራን ደመወዝ'), timetable: d('Timetable', 'የጊዜ ሰሌዳ'),
  library: d('Library', 'ቤተ-መጻሕፍት'), notifications: d('Notifications', 'ማስታወቂያ'),
  signin: d('Sign in', 'ግባ'), signout: d('Sign out', 'ውጣ'), email: d('Email', 'ኢሜይል'), password: d('Password', 'የይለፍ ቃል'),
  add: d('Add', 'ጨምር'), edit: d('Edit', 'አስተካክል'), delete: d('Delete', 'ሰርዝ'), save: d('Save', 'አስቀምጥ'), cancel: d('Cancel', 'ተው'),
  search: d('Search…', 'ፈልግ…'), empty: d('Nothing here yet. Use Add to create the first record.', 'እስካሁን ምንም የለም። ለመጀመር “ጨምር” ይጫኑ።'),
  print: d('Print / Save PDF', 'አትም / PDF አስቀምጥ'), welcome: d('Student Management System', 'የተማሪ ማስተዳደሪያ ሲስተም'),
  load: d('Load', 'አምጣ'), present: d('Present', 'ተገኝቷል'), absent: d('Absent', 'ቀርቷል'), late: d('Late', 'ዘግይቷል'),
  schoolreport: d('School Report', 'የትምህርት ቤት ሪፖርት'), export: d('Export Excel', 'ወደ Excel ላክ'),
  issue: d('Issue book', 'መጽሐፍ አስረክብ'), ret: d('Mark returned', 'ተመልሷል'),
};
