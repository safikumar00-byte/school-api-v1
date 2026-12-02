/**
 * Exams, Marks, Questions, Performance & Analytics Controller
 */
const {
  mockExamTypes,
  mockExamTimetable,
  mockStudentMarksTable,
  mockQuestions,
  mockAnswers,
} = require('../data/exams.data');
const { mockClasses } = require('../data/academic.data');
const { getLiveAttendanceData } = require('./attendance.controller');
const { formatPaginatedResponse } = require('../utils/response');

let examTimetable = [...mockExamTimetable];
let studentMarks = [...mockStudentMarksTable];
let questions = [...mockQuestions];
let answers = [...mockAnswers];

// Existing project grading rule (preserved from app/academics/student-marks.tsx)
function calculateGrade(obtained, max) {
  if (!max || max <= 0) return 'F';
  const pct = (obtained / max) * 100;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  return 'F';
}

function filterByScope(req, items) {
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

// Exam Timetable & Schedule CRUD
function getExamTimetable(req, res) {
  let filtered = filterByScope(req, examTimetable);
  const stdParam = req.query.standard || req.query.class_standard;
  if (stdParam) {
    const stdId = parseInt(stdParam, 10);
    filtered = filtered.filter((e) => !e.standard?.id || e.standard.id === stdId);
  }
  if (req.query.exam_types || req.query.exam_type) {
    const et = req.query.exam_types || req.query.exam_type;
    filtered = filtered.filter((e) => String(e.exam_type) === String(et) || e.name.toLowerCase().includes(String(et).toLowerCase()));
  }
  if (req.query.status && req.query.status !== 'all') {
    filtered = filtered.filter((e) => e.status === req.query.status);
  }
  return res.json(formatPaginatedResponse(req, filtered));
}

function createExamSchedule(req, res) {
  const { title, name, subject, class: className, date, time, duration, venue, maxMarks, teacher, is_online, standard } = req.body;
  const examTitle = title || name;
  if (!examTitle || !subject || !className || !date || !time) {
    return res.status(400).json({ detail: 'Exam title, subject, class, date, and time are required.' });
  }

  // Conflict detection on same class + date + overlapping time
  const parseMinutes = (t) => {
    const [h, m] = String(t).split(':').map((n) => parseInt(n, 10) || 0);
    return h * 60 + m;
  };
  const newStart = parseMinutes(time);
  const newEnd = newStart + (parseInt(duration, 10) || 120);

  const conflict = examTimetable.find((ex) => {
    if (ex.class !== className || ex.date !== date || ex.status === 'cancelled') return false;
    const exStart = parseMinutes(ex.time || '09:00');
    const exEnd = exStart + (parseInt(ex.duration, 10) || 120);
    return newStart < exEnd && newEnd > exStart;
  });

  if (conflict) {
    return res.status(409).json({
      detail: `Schedule conflict: ${className} already has "${conflict.title || conflict.name}" on ${date} at ${conflict.time}.`,
    });
  }

  const branch = req.body.branch || req.user?.branch?.id || 1;
  const organisation = req.user?.organization?.id || 1;
  const newItem = {
    id: Date.now(),
    name: examTitle,
    title: examTitle,
    subject,
    class: className,
    date,
    time,
    duration: parseInt(duration, 10) || 120,
    venue: venue || 'Main Exam Hall',
    maxMarks: parseInt(maxMarks, 10) || 100,
    status: 'upcoming',
    teacher: teacher || 'Priya Sharma',
    start_date: date,
    end_date: date,
    is_online: Boolean(is_online),
    branch,
    organisation,
    standard: standard || { id: 5, name: className.startsWith('11') ? 'Grade 11' : className.startsWith('12') ? 'Grade 12' : 'Grade 10' },
    exam_schedules: [
      { id: Date.now() + 1, start_time: time, end_time: time, department: { name: subject }, marks: parseInt(maxMarks, 10) || 100, date },
    ],
  };

  examTimetable.unshift(newItem);
  return res.status(201).json(newItem);
}

function updateExamSchedule(req, res) {
  const id = parseInt(req.params.id, 10);
  const idx = examTimetable.findIndex((e) => e.id === id);
  if (idx === -1) return res.status(404).json({ detail: 'Exam schedule not found.' });
  examTimetable[idx] = { ...examTimetable[idx], ...req.body };
  return res.json(examTimetable[idx]);
}

function deleteExamSchedule(req, res) {
  const id = parseInt(req.params.id, 10);
  examTimetable = examTimetable.filter((e) => e.id !== id);
  return res.status(204).send();
}

function getExamTypes(req, res) {
  return res.json(formatPaginatedResponse(req, mockExamTypes));
}

// Marks Table & Entry
function filterMarks(req) {
  let filtered = filterByScope(req, studentMarks);
  const userRole = (req.user?.role || '').toLowerCase();

  // Students & Parents view only their own / ward marks (Rohan Verma id: 11)
  if (userRole === 'student' || userRole === 'parent') {
    filtered = filtered.filter((m) => m.student?.id === 11 || m.student?.name === 'Rohan Verma');
  }

  if (req.query.standard) {
    const std = String(req.query.standard);
    filtered = filtered.filter((m) => String(m.standard_id) === std || m.student?.standard === std);
  }
  if (req.query.section) {
    filtered = filtered.filter((m) => m.section === req.query.section || m.student?.section === req.query.section);
  }
  if (req.query.exam_type) {
    filtered = filtered.filter((m) => m.exam_type === req.query.exam_type);
  }
  if (req.query.subject) {
    filtered = filtered.filter(
      (m) => String(m.subject?.id) === String(req.query.subject) || m.subject?.name?.toLowerCase() === String(req.query.subject).toLowerCase()
    );
  }
  return filtered;
}

function getStudentMarksTable(req, res) {
  return res.json(formatPaginatedResponse(req, filterMarks(req)));
}

function getStudentExamMarks(req, res) {
  return res.json(formatPaginatedResponse(req, filterMarks(req)));
}

function createStudentMark(req, res) {
  const { student_id, student_name, roll_number, subject_id, subject_name, exam_type, marks_obtained, total_marks, standard_id, section, overwrite } = req.body;
  const obtained = parseFloat(marks_obtained);
  const max = parseFloat(total_marks);

  if (!student_name && !student_id) {
    return res.status(400).json({ detail: 'Student selection is required.' });
  }
  if (!subject_name && !subject_id) {
    return res.status(400).json({ detail: 'Subject is required.' });
  }
  if (isNaN(max) || max <= 0) {
    return res.status(400).json({ detail: 'Maximum marks must be greater than zero.' });
  }
  if (isNaN(obtained) || obtained < 0 || obtained > max) {
    return res.status(400).json({ detail: `Obtained marks must be between 0 and ${max}.` });
  }

  const resolvedExamType = exam_type || 'Unit Test 1';
  const resolvedSubject = subject_name || 'Mathematics';
  const resolvedStudentName = student_name || 'Student';
  const resolvedStudentId = parseInt(student_id, 10) || 11;

  // Check duplicate entry for same student + subject + exam_type
  const dupIdx = studentMarks.findIndex(
    (m) =>
      (m.student?.id === resolvedStudentId || m.student?.name === resolvedStudentName) &&
      m.subject?.name?.toLowerCase() === resolvedSubject.toLowerCase() &&
      m.exam_type?.toLowerCase() === resolvedExamType.toLowerCase()
  );

  if (dupIdx !== -1 && !overwrite) {
    return res.status(409).json({
      detail: `Marks already exist for ${resolvedStudentName} in ${resolvedSubject} (${resolvedExamType}). Update existing entry instead.`,
      existing_id: studentMarks[dupIdx].id,
    });
  }

  const percentage = Number(((obtained / max) * 100).toFixed(1));
  const grade = calculateGrade(obtained, max);
  const branch = req.body.branch || req.user?.branch?.id || 1;
  const organisation = req.user?.organization?.id || 1;

  const markRecord = {
    id: dupIdx !== -1 ? studentMarks[dupIdx].id : Date.now(),
    student: {
      id: resolvedStudentId,
      name: resolvedStudentName,
      roll_number: roll_number || '10A03',
      standard: req.body.standard || 'Grade 10',
      section: section || 'Section A',
    },
    subject: {
      id: parseInt(subject_id, 10) || 1,
      name: resolvedSubject,
    },
    marks_obtained: obtained,
    total_marks: max,
    percentage,
    grade,
    exam_type: resolvedExamType,
    exam_date: new Date().toISOString().split('T')[0],
    standard_id: standard_id || 5,
    section: section || 'Section A',
    branch,
    organisation,
  };

  if (dupIdx !== -1) {
    studentMarks[dupIdx] = markRecord;
    return res.status(200).json(markRecord);
  }
  studentMarks.unshift(markRecord);
  return res.status(201).json(markRecord);
}

function updateStudentMark(req, res) {
  const id = parseInt(req.params.id, 10);
  const idx = studentMarks.findIndex((m) => m.id === id);
  if (idx === -1) return res.status(404).json({ detail: 'Mark entry not found.' });

  const current = studentMarks[idx];
  const obtained = req.body.marks_obtained !== undefined ? parseFloat(req.body.marks_obtained) : current.marks_obtained;
  const max = req.body.total_marks !== undefined ? parseFloat(req.body.total_marks) : current.total_marks;

  if (isNaN(max) || max <= 0 || isNaN(obtained) || obtained < 0 || obtained > max) {
    return res.status(400).json({ detail: `Obtained marks must be between 0 and ${max}.` });
  }

  studentMarks[idx] = {
    ...current,
    marks_obtained: obtained,
    total_marks: max,
    percentage: Number(((obtained / max) * 100).toFixed(1)),
    grade: calculateGrade(obtained, max),
    exam_type: req.body.exam_type || current.exam_type,
  };
  return res.json(studentMarks[idx]);
}

function deleteStudentMark(req, res) {
  const id = parseInt(req.params.id, 10);
  studentMarks = studentMarks.filter((m) => m.id !== id);
  return res.status(204).send();
}

// Dynamic Analytics computed from live studentMarks
function getStudentMarksAnalytics(req, res) {
  const scoped = filterMarks(req);

  // Subject-wise aggregation
  const bySubject = {};
  scoped.forEach((m) => {
    const sName = m.subject?.name || 'Subject';
    if (!bySubject[sName]) bySubject[sName] = [];
    bySubject[sName].push(m.percentage);
  });

  const subject_wise = Object.entries(bySubject).map(([subject, pcts]) => {
    const sum = pcts.reduce((a, b) => a + b, 0);
    const passed = pcts.filter((p) => p >= 50).length;
    return {
      subject,
      average_marks: Number((sum / pcts.length).toFixed(1)),
      highest_marks: Math.max(...pcts),
      lowest_marks: Math.min(...pcts),
      pass_percentage: Number(((passed / pcts.length) * 100).toFixed(1)),
      students_count: pcts.length,
    };
  });

  // Class-wise aggregation
  const byClass = {};
  scoped.forEach((m) => {
    const cName = `${m.student?.standard || 'Grade 10'} - ${m.section || m.student?.section || 'Section A'}`;
    if (!byClass[cName]) byClass[cName] = { pcts: [], students: new Set(), passedStudents: new Set(), failedStudents: new Set() };
    byClass[cName].pcts.push(m.percentage);
    const sKey = m.student?.id || m.student?.name;
    byClass[cName].students.add(sKey);
    if (m.percentage >= 50) byClass[cName].passedStudents.add(sKey);
    else byClass[cName].failedStudents.add(sKey);
  });

  const class_wise = Object.entries(byClass).map(([class_name, info]) => {
    const avg = info.pcts.reduce((a, b) => a + b, 0) / info.pcts.length;
    return {
      class_name,
      average_marks: Number(avg.toFixed(1)),
      total_students: info.students.size,
      passed_students: info.passedStudents.size,
      failed_students: info.failedStudents.size,
    };
  });

  const uniqueStudents = new Set(scoped.map((m) => m.student?.id || m.student?.name));
  const overallAvg = scoped.length > 0 ? scoped.reduce((a, b) => a + b.percentage, 0) / scoped.length : 0;
  const passEntries = scoped.filter((m) => m.percentage >= 50).length;
  const passRate = scoped.length > 0 ? (passEntries / scoped.length) * 100 : 0;

  const gradeBuckets = { 'A+': 0, A: 0, 'B+': 0, B: 0, C: 0, F: 0 };
  scoped.forEach((m) => {
    const g = m.grade || calculateGrade(m.marks_obtained, m.total_marks);
    gradeBuckets[g] = (gradeBuckets[g] || 0) + 1;
  });

  const grade_distribution = Object.entries(gradeBuckets)
    .filter(([, count]) => count > 0)
    .map(([grade, count]) => ({
      grade,
      count,
      percentage: Number(((count / scoped.length) * 100).toFixed(1)),
    }));

  return res.json({
    subject_wise,
    class_wise,
    overall_stats: {
      total_students: uniqueStudents.size,
      overall_average: Number(overallAvg.toFixed(1)),
      overall_pass_percentage: Number(passRate.toFixed(1)),
      grade_distribution,
    },
  });
}

// Question Bank CRUD
function getQuestions(req, res) {
  let filtered = filterByScope(req, questions);
  if (req.query.subject && req.query.subject !== 'All') {
    filtered = filtered.filter((q) => q.subject === req.query.subject);
  }
  if (req.query.type && req.query.type !== 'All') {
    filtered = filtered.filter((q) => q.type === req.query.type);
  }
  return res.json(formatPaginatedResponse(req, filtered));
}

function createQuestion(req, res) {
  const { type, subject, chapter, difficulty, question, options, correctAnswer, marks } = req.body;
  const parsedMarks = parseFloat(marks);

  if (!question || !String(question).trim()) {
    return res.status(400).json({ detail: 'Question text is required.' });
  }
  if (isNaN(parsedMarks) || parsedMarks <= 0) {
    return res.status(400).json({ detail: 'Marks must be greater than zero.' });
  }
  if (type === 'mcq') {
    const validOpts = Array.isArray(options) ? options.map((o) => String(o).trim()).filter(Boolean) : [];
    if (validOpts.length < 2) {
      return res.status(400).json({ detail: 'MCQ questions require at least 2 non-empty options.' });
    }
    if (!correctAnswer || !validOpts.includes(String(correctAnswer).trim())) {
      return res.status(400).json({ detail: 'MCQ questions must select a valid correct answer from the options.' });
    }
  } else if (!correctAnswer || !String(correctAnswer).trim()) {
    return res.status(400).json({ detail: 'Model / correct answer is required.' });
  }

  const newItem = {
    id: String(Date.now()),
    type: type || 'mcq',
    subject: subject || 'Mathematics',
    chapter: chapter || 'General',
    difficulty: difficulty || 'medium',
    question: String(question).trim(),
    options: type === 'mcq' ? options.map((o) => String(o).trim()).filter(Boolean) : type === 'true-false' ? ['True', 'False'] : undefined,
    correctAnswer: String(correctAnswer).trim(),
    marks: parsedMarks,
    createdBy: req.user?.username || 'Priya Sharma',
    createdAt: new Date().toISOString().split('T')[0],
    branch: req.body.branch || req.user?.branch?.id || 1,
    organisation: req.user?.organization?.id || 1,
  };
  questions.unshift(newItem);
  return res.status(201).json(newItem);
}

function deleteQuestion(req, res) {
  const id = String(req.params.id);
  questions = questions.filter((q) => String(q.id) !== id);
  return res.status(204).send();
}

// Student & Teacher Performance (live aggregation from marks + attendance + classes)
function getStudentPerformance(req, res) {
  const scopedMarks = filterMarks(req);
  const { classAttendance } = getLiveAttendanceData();
  const scopedAttendance = filterByScope(req, classAttendance);

  const byStudent = {};
  scopedMarks.forEach((m) => {
    const sid = m.student?.id || m.student?.name;
    if (!byStudent[sid]) {
      byStudent[sid] = {
        id: String(m.student?.id || sid),
        name: m.student?.name || 'Student',
        rollNumber: m.student?.roll_number || '10A00',
        class: `${m.student?.standard || 'Grade 10'} - ${m.section || m.student?.section || 'Section A'}`,
        subjectsMap: {},
      };
    }
    const subName = m.subject?.name || 'Subject';
    // Keep latest/highest or average per subject
    byStudent[sid].subjectsMap[subName] = {
      name: subName,
      marks: m.percentage,
      grade: m.grade,
      exam_type: m.exam_type,
    };
  });

  const students = Object.values(byStudent).map((st) => {
    const subjects = Object.values(st.subjectsMap);
    const avg = subjects.length > 0 ? Math.round(subjects.reduce((s, sub) => s + sub.marks, 0) / subjects.length) : 0;
    const stuAtt = scopedAttendance.filter((a) => String(a.student_id) === st.id || a.student_name === st.name);
    const attPct = stuAtt.length > 0
      ? Math.round((stuAtt.filter((a) => a.status === 'present').length / stuAtt.length) * 100)
      : 94;

    return {
      id: st.id,
      name: st.name,
      rollNumber: st.rollNumber,
      class: st.class,
      average: avg,
      overallGrade: calculateGrade(avg, 100),
      attendance: attPct,
      subjects,
    };
  });

  return res.json(formatPaginatedResponse(req, students));
}

function getTeacherPerformance(req, res) {
  const { staffAttendance } = getLiveAttendanceData();
  const scopedStaff = filterByScope(req, staffAttendance);
  const scopedClasses = filterByScope(req, mockClasses);

  const teachersBase = [
    { id: '1', name: 'Priya Sharma', subject: 'Mathematics', department: 'Mathematics', rating: 4.9, studentsCount: 74, classesCount: 14, branch: 1, organisation: 1, feedback: ['Outstanding board exam preparation', 'Highly structured algebra lessons'] },
    { id: '2', name: 'Dr. Evelyn Reed', subject: 'Science & Physics', department: 'Science & Physics', rating: 4.8, studentsCount: 82, classesCount: 12, branch: 1, organisation: 1, feedback: ['Engaging physics practical labs', 'Clear conceptual explanations'] },
    { id: '3', name: 'Alan Turing', subject: 'Computer Science', department: 'Computer Science & AI', rating: 4.9, studentsCount: 68, classesCount: 10, branch: 1, organisation: 1, feedback: ['Hands-on coding workshops', 'Excellent project mentorship'] },
    { id: '4', name: 'Dr. Robert Chen', subject: 'Mathematics', department: 'Mathematics', rating: 4.7, studentsCount: 76, classesCount: 11, branch: 1, organisation: 1, feedback: ['Strong analytical rigor', 'Helpful doubt clearing sessions'] },
    { id: '5', name: 'Dr. Marcus Bell', subject: 'Science & Math', department: 'Horizon Science Dept (Org B)', rating: 4.8, studentsCount: 58, classesCount: 10, branch: 3, organisation: 2, feedback: ['Strong STEM leadership at Horizon Academy'] },
  ];

  let scopedTeachers = filterByScope(req, teachersBase);
  const userRole = (req.user?.role || '').toLowerCase();
  if (userRole === 'teacher') {
    scopedTeachers = scopedTeachers.filter((t) => t.name === 'Priya Sharma');
  }

  const enriched = scopedTeachers.map((t) => {
    const attRow = scopedStaff.find((s) => s.teacher_name === t.name);
    const matchingClasses = scopedClasses.filter((c) => c.teacher === t.name);
    return {
      ...t,
      studentsCount: matchingClasses.length > 0 ? matchingClasses.reduce((s, c) => s + (c.student_count || 0), 0) : t.studentsCount,
      attendance: attRow ? (attRow.status === 'present' ? 98 : 88) : 96,
    };
  });

  return res.json(formatPaginatedResponse(req, enriched));
}

function getAnswers(req, res) {
  return res.json(formatPaginatedResponse(req, answers));
}

function createAnswer(req, res) {
  const newItem = {
    id: answers.length + 1,
    ...req.body,
  };
  answers.push(newItem);
  return res.status(201).json(newItem);
}

module.exports = {
  getExamTimetable,
  createExamSchedule,
  updateExamSchedule,
  deleteExamSchedule,
  getExamTypes,
  getStudentMarksTable,
  getStudentExamMarks,
  createStudentMark,
  updateStudentMark,
  deleteStudentMark,
  getStudentMarksAnalytics,
  getQuestions,
  createQuestion,
  deleteQuestion,
  getStudentPerformance,
  getTeacherPerformance,
  getAnswers,
  createAnswer,
};
