/**
 * Attendance Controller
 */
const {
  mockAttendanceDashboard,
  mockClassAttendance,
  mockStaffAttendance,
  mockAttendanceRecords,
  mockAttendanceAnalytics,
} = require('../data/attendance.data');
const { formatPaginatedResponse } = require('../utils/response');

let attendanceRecords = [...mockAttendanceRecords];
let classAttendance = [...mockClassAttendance];
let staffAttendance = [...mockStaffAttendance];

function filterByTenant(req, items) {
  let filtered = [...items];
  const orgId = req.user?.organization?.id || req.persona?.organization?.id;
  const isSuperuser = Boolean(req.user?.is_superuser);

  if (!isSuperuser && orgId) {
    filtered = filtered.filter((item) => {
      const itemOrg = item.organisation !== undefined ? item.organisation : (item.branch === 3 ? 2 : 1);
      return itemOrg === orgId;
    });
  }

  if (req.query.branch) {
    const branchId = parseInt(req.query.branch, 10);
    if (!isNaN(branchId)) {
      filtered = filtered.filter((item) => item.branch === undefined || item.branch === branchId);
    }
  }
  return filtered;
}

function getLiveDashboardStats(req) {
  const scopedClass = filterByTenant(req, classAttendance);
  const scopedStaff = filterByTenant(req, staffAttendance);

  const totalStudents = scopedClass.length || mockAttendanceDashboard.total_students;
  const presentStudents = scopedClass.filter((r) => r.status === 'present').length;
  const absentStudents = scopedClass.filter((r) => r.status === 'absent').length;
  const lateStudents = scopedClass.filter((r) => r.status === 'late').length;

  const totalTeachers = scopedStaff.length || mockAttendanceDashboard.total_teachers;
  const presentTeachers = scopedStaff.filter((r) => r.status === 'present').length;
  const absentTeachers = scopedStaff.filter((r) => r.status === 'absent').length;

  const studentPct = totalStudents > 0 ? Number(((presentStudents / totalStudents) * 100).toFixed(1)) : 0;
  const teacherPct = totalTeachers > 0 ? Number(((presentTeachers / totalTeachers) * 100).toFixed(1)) : 0;

  return {
    ...mockAttendanceDashboard,
    total_students: totalStudents,
    present_students: presentStudents,
    absent_students: absentStudents,
    late_students: lateStudents,
    total_teachers: totalTeachers,
    present_teachers: presentTeachers,
    absent_teachers: absentTeachers,
    student_attendance_percentage: studentPct,
    teacher_attendance_percentage: teacherPct,
    attendance_percentage: `${studentPct}%`,
  };
}

function getAttendanceDashboard(req, res) {
  return res.json(getLiveDashboardStats(req));
}

function getUserAttendanceDashboard(req, res) {
  const userId = parseInt(req.params.userId, 10) || 11;
  const userRecords = attendanceRecords.filter((r) => !r.student_id || r.student_id === userId);
  const totalDays = userRecords.length || 1;
  const presentDays = userRecords.filter((r) => r.status === 'present').length;
  const absentDays = userRecords.filter((r) => r.status === 'absent').length;
  const lateDays = userRecords.filter((r) => r.status === 'late').length;
  const pct = ((presentDays / totalDays) * 100).toFixed(1);

  return res.json({
    userId: String(userId),
    attendance_percentage: `${pct}%`,
    total_days: totalDays,
    present_days: presentDays,
    absent_days: absentDays,
    late_days: lateDays,
  });
}

function getAttendance(req, res) {
  let filtered = filterByTenant(req, attendanceRecords);
  const userRole = (req.user?.role || '').toLowerCase();

  // Student & Parent scope to own / ward (Rohan Verma, student_id: 11)
  if (userRole === 'student' || userRole === 'parent') {
    filtered = filtered.filter((r) => r.student_id === 11 || r.student_name === 'Rohan Verma');
  } else if (req.query.student_id) {
    const sid = parseInt(req.query.student_id, 10);
    if (!isNaN(sid)) filtered = filtered.filter((r) => r.student_id === sid);
  }

  if (req.query.standard) {
    filtered = filtered.filter((r) => !r.standard || r.standard === req.query.standard);
  }
  if (req.query.section) {
    filtered = filtered.filter((r) => !r.section || r.section === req.query.section);
  }
  if (req.query.date) {
    filtered = filtered.filter((r) => r.date === req.query.date);
  }
  if (req.query.status) {
    filtered = filtered.filter((r) => r.status === req.query.status);
  }

  return res.json(formatPaginatedResponse(req, filtered));
}

function createAttendance(req, res) {
  const date = req.body.date || new Date().toISOString().split('T')[0];
  const studentName = req.body.student_name || 'Rohan Verma';
  const studentId = req.body.student_id ? parseInt(req.body.student_id, 10) : 11;
  const status = req.body.status || 'present';
  const standard = req.body.standard || 'Grade 10';
  const section = req.body.section || 'Section A';
  const period = req.body.period || 'Period 1';
  const branch = req.body.branch || req.user?.branch?.id || 1;
  const organisation = req.user?.organization?.id || 1;

  // Prevent duplicate entry for same student + date + period (upsert / reject if strict flag)
  const existingIdx = attendanceRecords.findIndex(
    (r) => r.date === date && (r.student_id === studentId || r.student_name === studentName) && r.period === period
  );

  if (existingIdx !== -1) {
    if (req.body.prevent_duplicate) {
      return res.status(409).json({
        detail: `Duplicate attendance rejected: ${studentName} already marked for ${date} (${period}).`,
      });
    }
    attendanceRecords[existingIdx] = {
      ...attendanceRecords[existingIdx],
      status,
      remarks: req.body.remarks !== undefined ? req.body.remarks : attendanceRecords[existingIdx].remarks,
    };
  } else {
    const newRecord = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      student_id: studentId,
      student_name: studentName,
      standard,
      section,
      branch,
      organisation,
      date,
      status,
      subject: req.body.subject || 'General Class',
      period,
      teacher: req.body.teacher || 'Priya Sharma',
      remarks: req.body.remarks || '',
    };
    attendanceRecords.unshift(newRecord);
  }

  // Sync into daily classAttendance roster for same student + date
  const classIdx = classAttendance.findIndex(
    (c) => c.date === date && (c.student_id === studentId || c.student_name === studentName)
  );
  if (classIdx !== -1) {
    classAttendance[classIdx] = {
      ...classAttendance[classIdx],
      status,
      remarks: req.body.remarks !== undefined ? req.body.remarks : classAttendance[classIdx].remarks,
    };
    return res.status(200).json(classAttendance[classIdx]);
  } else {
    const newClassEntry = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      student_id: studentId,
      student_name: studentName,
      roll_number: req.body.roll_number || '10A00',
      status,
      date,
      standard,
      section,
      branch,
      organisation,
      remarks: req.body.remarks || '',
    };
    classAttendance.unshift(newClassEntry);
    return res.status(201).json(newClassEntry);
  }
}

function getAttendanceReport(req, res) {
  const sid = parseInt(req.query.student_id, 10) || 11;
  const records = attendanceRecords.filter((r) => r.student_id === sid);
  const total = records.length || 1;
  const present = records.filter((r) => r.status === 'present').length;
  return res.json({
    student_id: sid,
    overall_percentage: Number(((present / total) * 100).toFixed(1)),
    total_classes: total,
    attended_classes: present,
    monthly_breakdown: mockAttendanceAnalytics.monthly_trend,
  });
}

function getClassAttendance(req, res) {
  let filtered = filterByTenant(req, classAttendance);
  const userRole = (req.user?.role || '').toLowerCase();

  if (userRole === 'student' || userRole === 'parent') {
    filtered = filtered.filter((c) => c.student_id === 11 || c.student_name === 'Rohan Verma');
  }
  if (req.query.standard) {
    const std = String(req.query.standard).toLowerCase();
    filtered = filtered.filter((c) => c.standard.toLowerCase() === std || c.standard.toLowerCase().includes(std));
  }
  if (req.query.section) {
    const sec = String(req.query.section).toLowerCase();
    filtered = filtered.filter((c) => c.section.toLowerCase() === sec || c.section.toLowerCase().includes(sec));
  }
  if (req.query.date) {
    filtered = filtered.filter((c) => c.date === req.query.date);
  }
  if (req.query.status && req.query.status !== 'all') {
    filtered = filtered.filter((c) => c.status === req.query.status);
  }
  if (req.query.search) {
    const q = String(req.query.search).toLowerCase();
    filtered = filtered.filter(
      (c) =>
        (c.student_name && c.student_name.toLowerCase().includes(q)) ||
        (c.roll_number && c.roll_number.toLowerCase().includes(q))
    );
  }

  return res.json(formatPaginatedResponse(req, filtered));
}

function getStaffAttendance(req, res) {
  let filtered = filterByTenant(req, staffAttendance);
  if (req.query.date) {
    filtered = filtered.filter((s) => s.date === req.query.date);
  }
  if (req.query.department) {
    filtered = filtered.filter((s) => s.department === req.query.department);
  }
  return res.json(formatPaginatedResponse(req, filtered));
}

function createStaffAttendance(req, res) {
  const date = req.body.date || new Date().toISOString().split('T')[0];
  const teacherName = req.body.teacher_name || 'Priya Sharma';
  const status = req.body.status || 'present';
  const branch = req.body.branch || req.user?.branch?.id || 1;
  const organisation = req.user?.organization?.id || 1;

  const existingIdx = staffAttendance.findIndex((s) => s.date === date && s.teacher_name === teacherName);
  if (existingIdx !== -1) {
    staffAttendance[existingIdx] = { ...staffAttendance[existingIdx], status };
    return res.json(staffAttendance[existingIdx]);
  }
  const newItem = {
    id: Date.now(),
    teacher_name: teacherName,
    employee_id: req.body.employee_id || `EMP${staffAttendance.length + 101}`,
    status,
    date,
    department: req.body.department || 'General',
    branch,
    organisation,
  };
  staffAttendance.unshift(newItem);
  return res.status(201).json(newItem);
}

function getAttendanceAnalytics(req, res) {
  return res.json(mockAttendanceAnalytics);
}

function bulkCreateAttendance(req, res) {
  const records = Array.isArray(req.body.records) ? req.body.records : [];
  const date = req.body.date || new Date().toISOString().split('T')[0];
  const standard = req.body.standard || 'Grade 10';
  const section = req.body.section || 'Section A';
  const branch = req.body.branch || req.user?.branch?.id || 1;
  const organisation = req.user?.organization?.id || 1;

  if (records.length === 0) {
    return res.status(400).json({ detail: 'No attendance records provided.' });
  }

  let createdCount = 0;
  let updatedCount = 0;

  records.forEach((entry) => {
    const sid = entry.student_id;
    const sname = entry.student_name;
    const status = entry.status || 'present';
    const remarks = entry.remarks || '';

    const idx = classAttendance.findIndex(
      (c) =>
        c.date === date &&
        c.standard === standard &&
        c.section === section &&
        ((sid && c.student_id === sid) || (sname && c.student_name === sname))
    );

    if (idx !== -1) {
      classAttendance[idx] = { ...classAttendance[idx], status, remarks };
      updatedCount++;
    } else {
      classAttendance.unshift({
        id: Date.now() + Math.floor(Math.random() * 10000),
        student_id: sid || Date.now(),
        student_name: sname || 'Student',
        roll_number: entry.roll_number || '10A00',
        status,
        date,
        standard,
        section,
        branch,
        organisation,
        remarks,
      });
      createdCount++;
    }

    // Also update daily attendanceRecords summary
    const rIdx = attendanceRecords.findIndex(
      (r) => r.date === date && ((sid && r.student_id === sid) || (sname && r.student_name === sname))
    );
    if (rIdx !== -1) {
      attendanceRecords[rIdx] = { ...attendanceRecords[rIdx], status, remarks };
    } else {
      attendanceRecords.unshift({
        id: Date.now() + Math.floor(Math.random() * 10000),
        student_id: sid || Date.now(),
        student_name: sname || 'Student',
        standard,
        section,
        branch,
        organisation,
        date,
        status,
        subject: req.body.subject || 'Daily Roll Call',
        period: req.body.period || 'Period 1',
        teacher: req.user?.username || 'Priya Sharma',
        remarks,
      });
    }
  });

  return res.status(201).json({
    detail: `Saved attendance for ${records.length} student(s) (${createdCount} created, ${updatedCount} updated).`,
    count: records.length,
    created: createdCount,
    updated: updatedCount,
    dashboard: getLiveDashboardStats(req),
  });
}

function getLiveAttendanceData() {
  return { classAttendance, staffAttendance, attendanceRecords };
}

module.exports = {
  getAttendanceDashboard,
  getUserAttendanceDashboard,
  getAttendance,
  createAttendance,
  getAttendanceReport,
  getClassAttendance,
  getStaffAttendance,
  createStaffAttendance,
  getAttendanceAnalytics,
  bulkCreateAttendance,
  getLiveAttendanceData,
};
