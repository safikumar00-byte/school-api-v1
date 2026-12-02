/**
 * Tasks & Submissions Controller
 */
const { mockTasks, mockTaskSubmissions } = require('../data/tasks.data');
const { mockUsersList } = require('../data/users.data');
const { mockDepartments, mockStandards, mockSections } = require('../data/academic.data');
const { formatPaginatedResponse, applyScopeFilter } = require('../utils/response');
const { pushNotification } = require('./events.controller');

let tasks = [...mockTasks];
let taskSubmissions = [...mockTaskSubmissions];

function resolveNamedEntities(ids, catalog, mapName) {
  if (!Array.isArray(ids)) return [];
  return ids
    .map((entry) => {
      if (entry && typeof entry === 'object') return entry;
      const numericId = parseInt(entry, 10);
      const found = catalog.find((item) => item.id === numericId);
      if (found) {
        return {
          id: found.id,
          name: mapName ? mapName(found) : found.name,
        };
      }
      return { id: numericId, name: `ID ${numericId}` };
    })
    .filter((item) => !isNaN(item.id));
}

function getTasks(req, res) {
  let filtered = applyScopeFilter(req, tasks);
  const role = (req.user?.role || '').toLowerCase();
  const userId = req.user?.id;

  if (req.query.academic_year) {
    const ayId = parseInt(req.query.academic_year, 10);
    filtered = filtered.filter((t) => !t.academic_year || t.academic_year === ayId || t.academic_year?.id === ayId);
  }
  if (req.query.status && req.query.status !== 'all') {
    const s = String(req.query.status).toLowerCase();
    filtered = filtered.filter((t) => (t.status || '').toLowerCase() === s);
  }
  if (req.query.priority && req.query.priority !== 'all') {
    const p = String(req.query.priority).toLowerCase();
    filtered = filtered.filter((t) => (t.priority || '').toLowerCase() === p);
  }
  if (req.query.assigned_to === 'me' || req.query.scope === 'own' || role === 'student') {
    filtered = filtered.filter((t) => {
      const assignedList = Array.isArray(t.assigned_users) ? t.assigned_users : [];
      const matchesUser = assignedList.some((u) => u.id === userId || (req.user?.name && u.name === req.user.name));
      const matchesCreator = t.created_by?.id === userId;
      const matchesGrade10 =
        role === 'student' &&
        Array.isArray(t.standards) &&
        t.standards.some((st) => st.name === 'Grade 10');
      return matchesUser || matchesCreator || matchesGrade10;
    });
  }

  if (req.query.format === 'paginated') {
    return res.json(formatPaginatedResponse(req, filtered));
  }

  if (req.query.limit) {
    const limit = parseInt(req.query.limit, 10);
    if (!isNaN(limit) && limit > 0) {
      filtered = filtered.slice(0, limit);
    }
  }

  return res.json(filtered);
}

function createTask(req, res) {
  const title = (req.body.title || '').trim();
  if (!title) {
    return res.status(400).json({ detail: 'Task title is required.' });
  }
  const fromDate = req.body.from_date || new Date().toISOString().split('T')[0];
  const dueDate = req.body.due_date || fromDate;
  if (new Date(dueDate) < new Date(fromDate)) {
    return res.status(400).json({ detail: 'Due date cannot be earlier than start date.' });
  }

  const branch = parseInt(req.body.branch, 10) || req.user?.branch?.id || 1;
  const organisation = req.user?.organization?.id || (branch === 3 ? 2 : 1);

  const resolvedUsers = Array.isArray(req.body.assigned_users) && req.body.assigned_users.length > 0
    ? req.body.assigned_users
    : resolveNamedEntities(req.body.assigned_to_users, mockUsersList, (u) => `${u.first_name} ${u.last_name}`.trim());

  const resolvedDepts = Array.isArray(req.body.departments) && req.body.departments.length > 0
    ? req.body.departments
    : resolveNamedEntities(req.body.assigned_to_departments, mockDepartments);

  const resolvedStds = Array.isArray(req.body.standards) && req.body.standards.length > 0
    ? req.body.standards
    : resolveNamedEntities(req.body.assigned_to_standards, mockStandards);

  const resolvedSecs = Array.isArray(req.body.sections) && req.body.sections.length > 0
    ? req.body.sections
    : resolveNamedEntities(req.body.assigned_to_sections, mockSections);

  const maxId = tasks.reduce((max, t) => Math.max(max, t.id || 0), 0);
  const newItem = {
    id: maxId + 1,
    title,
    description: req.body.description || '',
    from_date: fromDate,
    due_date: dueDate,
    created_by:
      typeof req.body.created_by === 'object' && req.body.created_by
        ? req.body.created_by
        : { id: req.user?.id || 1, name: req.user?.name || 'Alexander Hamilton' },
    assigned_users: resolvedUsers,
    departments: resolvedDepts,
    standards: resolvedStds,
    sections: resolvedSecs,
    is_submitted: false,
    submission_task_percentage: 0,
    priority: req.body.priority || 'Medium',
    status: req.body.status || 'Pending',
    branch,
    academic_year: parseInt(req.body.academic_year, 10) || 1,
    organisation,
  };
  tasks.unshift(newItem);

  pushNotification({
    title: `New Task Assigned: ${newItem.title}`,
    message: `Due on ${newItem.due_date}. Priority: ${newItem.priority}.`,
    notification_type: 'Task',
    notification_sub_type: 'Assignment',
    link: '/tasks/task-list',
    branch,
    organisation,
  });

  return res.status(201).json(newItem);
}

function getTaskById(req, res) {
  const item = tasks.find((t) => t.id === parseInt(req.params.id, 10));
  if (!item) return res.status(404).json({ detail: 'Not found.' });
  return res.json(item);
}

function updateTask(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Not found.' });

  const current = tasks[index];
  const fromDate = req.body.from_date || current.from_date;
  const dueDate = req.body.due_date || current.due_date;
  if (fromDate && dueDate && new Date(dueDate) < new Date(fromDate)) {
    return res.status(400).json({ detail: 'Due date cannot be earlier than start date.' });
  }

  const updates = { ...req.body };
  if (Array.isArray(req.body.assigned_to_users)) {
    updates.assigned_users = resolveNamedEntities(req.body.assigned_to_users, mockUsersList, (u) => `${u.first_name} ${u.last_name}`.trim());
  }
  if (Array.isArray(req.body.assigned_to_departments)) {
    updates.departments = resolveNamedEntities(req.body.assigned_to_departments, mockDepartments);
  }
  if (Array.isArray(req.body.assigned_to_standards)) {
    updates.standards = resolveNamedEntities(req.body.assigned_to_standards, mockStandards);
  }
  if (Array.isArray(req.body.assigned_to_sections)) {
    updates.sections = resolveNamedEntities(req.body.assigned_to_sections, mockSections);
  }

  tasks[index] = { ...current, ...updates };
  return res.json(tasks[index]);
}

function deleteTask(req, res) {
  const id = parseInt(req.params.id, 10);
  tasks = tasks.filter((t) => t.id !== id);
  return res.status(204).send();
}

function getTaskSubmissions(req, res) {
  let filtered = applyScopeFilter(req, taskSubmissions);
  const role = (req.user?.role || '').toLowerCase();

  if (role === 'student') {
    filtered = filtered.filter(
      (s) => s.submitted_by_detail?.id === req.user?.id || s.user?.id === req.user?.id
    );
  }

  if (req.query.task) {
    const taskId = parseInt(req.query.task, 10);
    filtered = filtered.filter((s) => s.task_id === taskId || s.task?.id === taskId);
  }
  if (req.query.status && req.query.status !== 'all') {
    const statusFilter = String(req.query.status).toLowerCase();
    filtered = filtered.filter((s) => (s.status || '').toLowerCase() === statusFilter);
  }
  if (req.query.submitted_by) {
    const uid = parseInt(req.query.submitted_by, 10);
    filtered = filtered.filter((s) => s.submitted_by_detail?.id === uid || s.user?.id === uid);
  }
  if (req.query.search) {
    const q = String(req.query.search).toLowerCase();
    filtered = filtered.filter(
      (s) =>
        (s.submission_notes && s.submission_notes.toLowerCase().includes(q)) ||
        (s.task?.title && s.task.title.toLowerCase().includes(q)) ||
        (s.submitted_by_detail?.name && s.submitted_by_detail.name.toLowerCase().includes(q))
    );
  }

  return res.json(formatPaginatedResponse(req, filtered));
}

function createTaskSubmission(req, res) {
  const notes = (req.body.submission_notes || req.body.content || '').trim();
  const link = (req.body.submission_link || '').trim();
  if (!notes && !link && !req.body.title && !req.body.name) {
    return res.status(400).json({ detail: 'Submission notes or link is required.' });
  }

  const taskId = parseInt(req.body.task_id || req.body.task, 10);
  const linkedTask = !isNaN(taskId) ? tasks.find((t) => t.id === taskId) : null;
  const branch = linkedTask?.branch || req.user?.branch?.id || 1;
  const organisation = linkedTask?.organisation || req.user?.organization?.id || 1;
  const submitter = {
    id: req.user?.id || 11,
    name: req.user?.name || req.body.submitted_by_name || 'Rohan Verma',
    email: req.user?.email || 'rohan.v@student.visionariesai.com',
  };

  const maxId = taskSubmissions.reduce((max, s) => Math.max(max, s.id || 0), 0);
  const nowIso = new Date().toISOString();
  const newItem = {
    id: maxId + 1,
    task: linkedTask
      ? {
          id: linkedTask.id,
          title: linkedTask.title,
          description: linkedTask.description,
          due_date: linkedTask.due_date,
          created_by: linkedTask.created_by,
        }
      : req.body.task && typeof req.body.task === 'object'
        ? req.body.task
        : { id: taskId || 1, title: req.body.task_title || 'General Task', due_date: nowIso.split('T')[0] },
    task_id: linkedTask ? linkedTask.id : (taskId || 1),
    task_title: linkedTask ? linkedTask.title : (req.body.task_title || 'General Task'),
    user: { id: submitter.id, name: submitter.name },
    submitted_by_detail: submitter,
    submission_notes: notes || req.body.title || req.body.name || 'Submitted task response',
    submission_link: link,
    content: notes,
    submission_date: nowIso,
    submitted_at: nowIso,
    status: 'submitted',
    comments: '',
    feedback: '',
    rating: null,
    branch,
    organisation,
  };
  taskSubmissions.unshift(newItem);

  if (linkedTask) {
    linkedTask.is_submitted = true;
    linkedTask.status = 'In Review';
    linkedTask.submission_task_percentage = Math.max(linkedTask.submission_task_percentage || 0, 80);
  }

  pushNotification({
    title: `Task Submission Received`,
    message: `${submitter.name} submitted work for "${newItem.task_title}".`,
    notification_type: 'Task',
    notification_sub_type: 'Submission',
    link: '/tasks/task-submissions',
    branch,
    organisation,
  });

  return res.status(201).json(newItem);
}

function updateTaskSubmission(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = taskSubmissions.findIndex((s) => s.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Not found.' });

  const nextStatus = req.body.status
    ? String(req.body.status).toLowerCase()
    : taskSubmissions[index].status;

  if (req.body.status && !['submitted', 'reviewed', 'approved', 'rejected'].includes(nextStatus)) {
    return res.status(400).json({ detail: 'Invalid submission review status.' });
  }

  const updatedComments = req.body.comments ?? req.body.feedback ?? taskSubmissions[index].comments;
  taskSubmissions[index] = {
    ...taskSubmissions[index],
    ...req.body,
    status: nextStatus,
    comments: updatedComments,
    feedback: updatedComments,
    reviewed_by: { id: req.user?.id || 1, name: req.user?.name || 'Alexander Hamilton' },
    reviewed_at: new Date().toISOString(),
  };

  // Sync status back to parent task
  const linkedTask = tasks.find((t) => t.id === taskSubmissions[index].task_id);
  if (linkedTask) {
    if (nextStatus === 'approved') {
      linkedTask.status = 'Completed';
      linkedTask.is_submitted = true;
      linkedTask.submission_task_percentage = 100;
    } else if (nextStatus === 'rejected') {
      linkedTask.status = 'In Progress';
      linkedTask.is_submitted = false;
      linkedTask.submission_task_percentage = 50;
    } else if (nextStatus === 'reviewed') {
      linkedTask.status = 'In Review';
      linkedTask.submission_task_percentage = 85;
    }
  }

  pushNotification({
    title: `Task Submission ${nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)}`,
    message: `Submission for "${taskSubmissions[index].task_title}" marked ${nextStatus}.`,
    notification_type: 'Task',
    notification_sub_type: 'Review',
    link: '/tasks/task-submissions',
    branch: taskSubmissions[index].branch || 1,
    organisation: taskSubmissions[index].organisation || 1,
  });

  return res.json(taskSubmissions[index]);
}

function deleteTaskSubmission(req, res) {
  const id = parseInt(req.params.id, 10);
  taskSubmissions = taskSubmissions.filter((s) => s.id !== id);
  return res.status(204).send();
}

module.exports = {
  getTasks,
  createTask,
  getTaskById,
  updateTask,
  deleteTask,
  getTaskSubmissions,
  createTaskSubmission,
  updateTaskSubmission,
  deleteTaskSubmission,
};
