/**
 * Academic Management Controller
 */
const {
  mockAcademicYears,
  mockBranches,
  mockDepartments,
  mockStandards,
  mockSections,
  mockSubjects,
  mockClasses,
  mockClassrooms,
  mockOnlineClasses,
  mockPeriods,
  mockTeacherTimetable,
  mockClassTimetables,
  mockRooms,
} = require('../data/academic.data');
const { formatPaginatedResponse } = require('../utils/response');

// In-memory state
let academicYears = [...mockAcademicYears];
let branches = [...mockBranches];
let departments = [...mockDepartments];
let standards = [...mockStandards];
let sections = [...mockSections];
let subjects = [...mockSubjects];
let classes = [...mockClasses];
let classrooms = [...mockClassrooms];
let onlineClasses = [...mockOnlineClasses];
let periods = [...mockPeriods];
let teacherTimetable = JSON.parse(JSON.stringify(mockTeacherTimetable));
let classTimetables = JSON.parse(JSON.stringify(mockClassTimetables));
let rooms = [...mockRooms];

function applyScopeFilter(req, items, branchField = 'branch') {
  let filtered = [...items];
  const orgId = req.user?.organization?.id || req.persona?.organization?.id;
  const isSuperuser = Boolean(req.user?.is_superuser);

  if (!isSuperuser && orgId) {
    filtered = filtered.filter((item) => {
      const itemOrg = item.organisation !== undefined ? item.organisation : (item[branchField] === 3 ? 2 : 1);
      return itemOrg === orgId;
    });
  }

  if (req.query.branch) {
    const branchId = parseInt(req.query.branch, 10);
    if (!isNaN(branchId)) {
      filtered = filtered.filter((item) => {
        const bId = typeof item[branchField] === 'object' ? item[branchField]?.id : item[branchField];
        return bId === undefined || bId === branchId;
      });
    }
  }

  return filtered;
}

// Academic Years
function getAcademicYears(req, res) {
  return res.json(formatPaginatedResponse(req, academicYears));
}

function createAcademicYear(req, res) {
  const newItem = {
    id: academicYears.length + 1,
    name: req.body.name || 'New Academic Year',
    start_date: req.body.start_date || '2027-04-01',
    end_date: req.body.end_date || '2028-03-31',
    is_active: req.body.is_active !== undefined ? req.body.is_active : true,
    created: new Date().toISOString(),
    modified: new Date().toISOString(),
  };
  academicYears.push(newItem);
  return res.status(201).json(newItem);
}

function getAcademicYearById(req, res) {
  const item = academicYears.find((y) => y.id === parseInt(req.params.id, 10));
  if (!item) return res.status(404).json({ detail: 'Not found.' });
  return res.json(item);
}

function updateAcademicYear(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = academicYears.findIndex((y) => y.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Not found.' });
  academicYears[index] = { ...academicYears[index], ...req.body, modified: new Date().toISOString() };
  return res.json(academicYears[index]);
}

function deleteAcademicYear(req, res) {
  const id = parseInt(req.params.id, 10);
  academicYears = academicYears.filter((y) => y.id !== id);
  return res.status(204).send();
}

// Branches
function getBranches(req, res) {
  let filtered = [...branches];
  const orgId = req.persona?.organization?.id || (req.query.organisation ? parseInt(req.query.organisation, 10) : null);
  if (orgId) {
    filtered = filtered.filter((b) => {
      const bOrg = b.organisation !== undefined ? b.organisation : (b.id === 3 ? 2 : 1);
      return bOrg === orgId;
    });
  }
  if (req.query.is_active !== undefined) {
    const isActive = req.query.is_active === 'true' || req.query.is_active === true;
    filtered = filtered.filter((b) => b.is_active === isActive);
  }
  return res.json(formatPaginatedResponse(req, filtered));
}

function createBranch(req, res) {
  const newItem = {
    id: branches.length + 1,
    name: req.body.name || 'New Campus Branch',
    organisation: req.user?.organization?.id || 1,
    address: req.body.address || 'Address pending',
    phone: req.body.phone || '+91 98765 00000',
    email: req.body.email || 'branch@visionariesai.com',
    is_active: true,
    location: req.body.location || { latitude: 12.9716, longitude: 77.5946 },
    created: new Date().toISOString(),
    modified: new Date().toISOString(),
  };
  branches.push(newItem);
  return res.status(201).json(newItem);
}

function getBranchById(req, res) {
  const item = branches.find((b) => b.id === parseInt(req.params.id, 10));
  if (!item) return res.status(404).json({ detail: 'Not found.' });

  const user = req.user || req.persona;
  if (user && !user.is_superuser && user.organization?.id) {
    const branchOrg = item.organisation !== undefined ? item.organisation : (item.id === 3 ? 2 : 1);
    if (branchOrg !== user.organization.id) {
      return res.status(403).json({
        detail: `You do not have permission to access resources belonging to Organization ${branchOrg}.`,
      });
    }
  }
  return res.json(item);
}

function updateBranch(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = branches.findIndex((b) => b.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Not found.' });
  branches[index] = { ...branches[index], ...req.body, modified: new Date().toISOString() };
  return res.json(branches[index]);
}

function deleteBranch(req, res) {
  const id = parseInt(req.params.id, 10);
  branches = branches.filter((b) => b.id !== id);
  return res.status(204).send();
}

// Departments
function getDepartments(req, res) {
  const filtered = applyScopeFilter(req, departments);
  return res.json(formatPaginatedResponse(req, filtered));
}

function createDepartment(req, res) {
  const newItem = {
    id: departments.length + 1,
    name: req.body.name,
    department_type: req.body.department_type || 'Teaching',
    is_active: true,
    staff_count: 0,
    head_of_the_department: req.body.head_of_the_department,
    branch: req.body.branch || branches[0],
    organisation: req.user?.organization?.id || 1,
    description: req.body.description || '',
    access_to_all_users: true,
    created: new Date().toISOString(),
    modified: new Date().toISOString(),
  };
  departments.push(newItem);
  return res.status(201).json(newItem);
}

function getDepartmentById(req, res) {
  const item = departments.find((d) => d.id === parseInt(req.params.id, 10));
  if (!item) return res.status(404).json({ detail: 'Not found.' });
  return res.json(item);
}

function updateDepartment(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = departments.findIndex((d) => d.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Not found.' });
  departments[index] = { ...departments[index], ...req.body, modified: new Date().toISOString() };
  return res.json(departments[index]);
}

function deleteDepartment(req, res) {
  const id = parseInt(req.params.id, 10);
  departments = departments.filter((d) => d.id !== id);
  return res.status(204).send();
}

function addTeachersToDepartment(req, res) {
  return res.json({ detail: 'Teachers added successfully.' });
}

// Standards (Grades)
function getStandards(req, res) {
  const filtered = applyScopeFilter(req, standards);
  return res.json(formatPaginatedResponse(req, filtered));
}

function createStandard(req, res) {
  const newItem = {
    id: standards.length + 1,
    name: req.body.name,
    branch: req.body.branch || 1,
    organisation: req.user?.organization?.id || 1,
    academic_year: req.body.academic_year || 1,
    is_active: true,
  };
  standards.push(newItem);
  return res.status(201).json(newItem);
}

function getStandardById(req, res) {
  const item = standards.find((s) => s.id === parseInt(req.params.id, 10));
  if (!item) return res.status(404).json({ detail: 'Not found.' });
  return res.json(item);
}

function updateStandard(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = standards.findIndex((s) => s.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Not found.' });
  standards[index] = { ...standards[index], ...req.body };
  return res.json(standards[index]);
}

function deleteStandard(req, res) {
  const id = parseInt(req.params.id, 10);
  standards = standards.filter((s) => s.id !== id);
  return res.status(204).send();
}

// Sections
function getSections(req, res) {
  let filtered = applyScopeFilter(req, sections);
  if (req.query.standard) {
    const stdId = parseInt(req.query.standard, 10);
    if (!isNaN(stdId)) {
      filtered = filtered.filter((s) => s.standard === stdId);
    }
  }
  return res.json(formatPaginatedResponse(req, filtered));
}

// Subjects
function getSubjects(req, res) {
  const filtered = applyScopeFilter(req, subjects);
  return res.json(formatPaginatedResponse(req, filtered));
}

// Classes
function getClasses(req, res) {
  let filtered = applyScopeFilter(req, classes);
  if (req.query.standard) {
    const std = String(req.query.standard).toLowerCase();
    filtered = filtered.filter((c) => c.standard.toLowerCase() === std || String(c.standard_id) === std);
  }
  if (req.query.search) {
    const q = String(req.query.search).toLowerCase();
    filtered = filtered.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.teacher.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q)
    );
  }
  return res.json(formatPaginatedResponse(req, filtered));
}

function createClass(req, res) {
  if (!req.body.name || !req.body.standard) {
    return res.status(400).json({ detail: 'Class name and standard are required.' });
  }
  const newItem = {
    id: classes.length + 1,
    name: req.body.name,
    standard: req.body.standard,
    standard_id: req.body.standard_id || 5,
    section: req.body.section || 'Section A',
    subject: req.body.subject || 'General Curriculum',
    teacher: req.body.teacher || 'Staff Member',
    schedule: req.body.schedule || 'Mon - Fri, 08:30 AM - 03:30 PM',
    room: req.body.room || 'Room 101',
    student_count: parseInt(req.body.student_count, 10) || 30,
    capacity: parseInt(req.body.capacity, 10) || 40,
    branch: req.body.branch || req.user?.branch?.id || 1,
    organisation: req.user?.organization?.id || 1,
    academic_year: req.body.academic_year || 1,
    is_active: true,
  };
  classes.push(newItem);
  return res.status(201).json(newItem);
}

function updateClass(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = classes.findIndex((c) => c.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Class not found.' });
  classes[index] = { ...classes[index], ...req.body };
  return res.json(classes[index]);
}

function deleteClass(req, res) {
  const id = parseInt(req.params.id, 10);
  classes = classes.filter((c) => c.id !== id);
  return res.status(204).send();
}

// Classrooms
function getClassrooms(req, res) {
  const filtered = applyScopeFilter(req, classrooms);
  return res.json(formatPaginatedResponse(req, filtered));
}

function createClassroom(req, res) {
  if (!req.body.name || !req.body.grade || !req.body.roomNo) {
    return res.status(400).json({ detail: 'Classroom name, grade, and room number are required.' });
  }
  const newItem = {
    id: String(Date.now()),
    name: req.body.name,
    grade: req.body.grade,
    section: req.body.section || 'Section A',
    roomNo: req.body.roomNo,
    teacher: req.body.teacher || 'Unassigned',
    studentCount: parseInt(req.body.studentCount, 10) || 0,
    capacity: parseInt(req.body.capacity, 10) || 35,
    subjects: Array.isArray(req.body.subjects) ? req.body.subjects : [],
    status: req.body.status || 'active',
    branch: req.body.branch || req.user?.branch?.id || 1,
    organisation: req.user?.organization?.id || 1,
  };
  classrooms.unshift(newItem);
  return res.status(201).json(newItem);
}

function updateClassroom(req, res) {
  const id = String(req.params.id);
  const index = classrooms.findIndex((c) => String(c.id) === id);
  if (index === -1) return res.status(404).json({ detail: 'Classroom not found.' });
  classrooms[index] = { ...classrooms[index], ...req.body };
  return res.json(classrooms[index]);
}

function deleteClassroom(req, res) {
  const id = String(req.params.id);
  classrooms = classrooms.filter((c) => String(c.id) !== id);
  return res.status(204).send();
}

// Online Classes
function getOnlineClasses(req, res) {
  const filtered = applyScopeFilter(req, onlineClasses);
  return res.json(formatPaginatedResponse(req, filtered));
}

function createOnlineClass(req, res) {
  if (!req.body.subject || !req.body.teacher || !req.body.date || !req.body.time) {
    return res.status(400).json({ detail: 'Subject, teacher, date, and time are required.' });
  }
  const newItem = {
    id: String(Date.now()),
    subject: req.body.subject,
    teacher: req.body.teacher,
    standard: req.body.standard || 'Grade 10',
    section: req.body.section || 'Section A',
    date: req.body.date,
    time: req.body.time,
    duration: parseInt(req.body.duration, 10) || 60,
    meetingLink: req.body.meetingLink || 'https://meet.google.com/vai-live-session',
    status: req.body.status || 'upcoming',
    recordingLink: req.body.recordingLink,
    branch: req.body.branch || req.user?.branch?.id || 1,
    organisation: req.user?.organization?.id || 1,
  };
  onlineClasses.unshift(newItem);
  return res.status(201).json(newItem);
}

function updateOnlineClass(req, res) {
  const id = String(req.params.id);
  const index = onlineClasses.findIndex((c) => String(c.id) === id);
  if (index === -1) return res.status(404).json({ detail: 'Online class not found.' });
  onlineClasses[index] = { ...onlineClasses[index], ...req.body };
  return res.json(onlineClasses[index]);
}

function deleteOnlineClass(req, res) {
  const id = String(req.params.id);
  onlineClasses = onlineClasses.filter((c) => String(c.id) !== id);
  return res.status(204).send();
}

// Rooms
function getRooms(req, res) {
  return res.json(formatPaginatedResponse(req, rooms));
}

// Periods
function getPeriods(req, res) {
  let filtered = applyScopeFilter(req, periods);
  if (req.query.section__name) {
    filtered = filtered.filter((p) => !p.section_name || p.section_name === req.query.section__name);
  }
  if (req.query.day) {
    filtered = filtered.filter((p) => !p.day || p.day.toLowerCase() === String(req.query.day).toLowerCase());
  }
  return res.json(formatPaginatedResponse(req, filtered));
}

function createPeriod(req, res) {
  const { teacher_key, period_number, day, department, teacher, section } = req.body;
  const targetTeacher = teacher_key || teacher || 'Priya Sharma';
  const targetDay = day || 'Monday';
  const pNum = parseInt(period_number, 10) || periods.length + 1;

  if (!teacherTimetable[targetTeacher]) {
    teacherTimetable[targetTeacher] = {};
  }
  if (!teacherTimetable[targetTeacher][targetDay]) {
    teacherTimetable[targetTeacher][targetDay] = [];
  }

  const nameParts = targetTeacher.split(' ');
  const sectionParts = (section || 'Grade 10 Section A').split('Section ');
  const newEntry = {
    id: Date.now(),
    day: targetDay,
    period_number: pNum,
    teacher: { id: 12, first_name: nameParts[0] || targetTeacher, last_name: nameParts.slice(1).join(' ') || '' },
    section: {
      name: sectionParts.length > 1 ? `Section ${sectionParts[1]}` : (section || 'Section A'),
      standard: { name: sectionParts[0]?.trim() || 'Grade 10' },
    },
    department: { name: department || 'Mathematics' },
    room: req.body.room || 'Room 101',
  };

  // Avoid duplicate slot on same teacher/day/period
  const existingIdx = teacherTimetable[targetTeacher][targetDay].findIndex((e) => e.period_number === pNum);
  if (existingIdx !== -1) {
    teacherTimetable[targetTeacher][targetDay][existingIdx] = newEntry;
  } else {
    teacherTimetable[targetTeacher][targetDay].push(newEntry);
  }

  const newPeriod = {
    id: newEntry.id,
    name: req.body.name || `Period ${pNum}`,
    period_number: pNum,
    start_time: req.body.start_time || '09:00:00',
    end_time: req.body.end_time || '09:45:00',
    is_break: !!req.body.is_break,
    department_name: department || 'Mathematics',
    teacher_name: targetTeacher,
    section_name: newEntry.section.name,
    day: targetDay,
    branch: req.body.branch || 1,
  };
  periods.push(newPeriod);

  return res.status(201).json(newEntry);
}

function updatePeriod(req, res) {
  const id = parseInt(req.params.id, 10);
  let updated = null;

  Object.keys(teacherTimetable).forEach((tKey) => {
    Object.keys(teacherTimetable[tKey]).forEach((dKey) => {
      const idx = teacherTimetable[tKey][dKey].findIndex((e) => e.id === id);
      if (idx !== -1) {
        const current = teacherTimetable[tKey][dKey][idx];
        teacherTimetable[tKey][dKey][idx] = {
          ...current,
          department: req.body.department ? { name: req.body.department } : current.department,
          section: req.body.section
            ? { name: req.body.section, standard: current.section?.standard || { name: 'Grade 10' } }
            : current.section,
        };
        updated = teacherTimetable[tKey][dKey][idx];
      }
    });
  });

  if (updated) return res.json(updated);

  const index = periods.findIndex((p) => p.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Not found.' });
  periods[index] = { ...periods[index], ...req.body };
  return res.json(periods[index]);
}

function deletePeriod(req, res) {
  const id = parseInt(req.params.id, 10);
  Object.keys(teacherTimetable).forEach((tKey) => {
    Object.keys(teacherTimetable[tKey]).forEach((dKey) => {
      teacherTimetable[tKey][dKey] = teacherTimetable[tKey][dKey].filter((e) => e.id !== id);
    });
  });
  periods = periods.filter((p) => p.id !== id);
  return res.status(204).send();
}

// Timetables & Availability
function getTeacherTimetable(req, res) {
  // If student or parent role, still reject or restrict to empty unless authorized by middleware;
  // for teachers/admins return teacher-keyed timetable map
  return res.json(teacherTimetable);
}

function getClassTimetable(req, res) {
  const classKey = req.query.class_name || req.query.class;
  if (classKey && classTimetables[classKey]) {
    return res.json({ class_name: classKey, timetable: classTimetables[classKey], all: classTimetables });
  }
  return res.json({ all: classTimetables });
}

function updateClassTimetable(req, res) {
  const { class_name, day, period_index, slot } = req.body;
  if (!class_name || !day || period_index === undefined) {
    return res.status(400).json({ detail: 'class_name, day, and period_index are required.' });
  }
  if (!classTimetables[class_name]) {
    classTimetables[class_name] = {};
  }
  if (!classTimetables[class_name][day]) {
    classTimetables[class_name][day] = [{}, {}, {}, {}, {}, {}, {}];
  }
  classTimetables[class_name][day][period_index] = slot || {};
  return res.json({ class_name, day, period_index, slot: classTimetables[class_name][day][period_index], all: classTimetables });
}

function getAvailablePeriods(req, res) {
  return res.json({
    available_periods: periods.filter((p) => !p.is_break),
  });
}

function getAvailableTeachers(req, res) {
  return res.json({
    available_teachers: [
      { id: 12, name: 'Priya Sharma', department: 'Mathematics' },
      { id: 2, name: 'Sarah Johnson', department: 'Mathematics' },
      { id: 3, name: 'Dr. Robert Chen', department: 'Mathematics' },
      { id: 4, name: 'Dr. Evelyn Reed', department: 'Science & Physics' },
      { id: 5, name: 'Alan Turing', department: 'Computer Science & AI' },
    ],
  });
}

module.exports = {
  getAcademicYears,
  createAcademicYear,
  getAcademicYearById,
  updateAcademicYear,
  deleteAcademicYear,
  getBranches,
  createBranch,
  getBranchById,
  updateBranch,
  deleteBranch,
  getDepartments,
  createDepartment,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
  addTeachersToDepartment,
  getStandards,
  createStandard,
  getStandardById,
  updateStandard,
  deleteStandard,
  getSections,
  getSubjects,
  getClasses,
  createClass,
  updateClass,
  deleteClass,
  getClassrooms,
  createClassroom,
  updateClassroom,
  deleteClassroom,
  getOnlineClasses,
  createOnlineClass,
  updateOnlineClass,
  deleteOnlineClass,
  getRooms,
  getPeriods,
  createPeriod,
  updatePeriod,
  deletePeriod,
  getTeacherTimetable,
  getClassTimetable,
  updateClassTimetable,
  getAvailablePeriods,
  getAvailableTeachers,
};
