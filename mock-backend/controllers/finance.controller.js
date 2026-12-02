/**
 * Finance, Fees, Expenditures & Payroll Controller
 */
const {
  mockFeeTypes,
  mockFees,
  mockFeeDashboardAnalytics,
  mockTotalFeeSummary,
  mockFeeSummary,
  mockFeePayments,
  mockExpenditures,
  mockExpenditureSummary,
  mockSalaryCategories,
  mockSalaryTemplatesGrouped,
} = require('../data/finance.data');
const { formatPaginatedResponse } = require('../utils/response');

let feeTypes = [...mockFeeTypes];
let fees = [...mockFees];
let expenditures = [...mockExpenditures];
let salaryCategories = [...mockSalaryCategories];
let salaryTemplates = [...mockSalaryTemplatesGrouped];

// Fees
function getFees(req, res) {
  return res.json(formatPaginatedResponse(req, fees));
}

function createFee(req, res) {
  const newItem = {
    id: fees.length + 1,
    amount: req.body.amount || 10000,
    due_date: req.body.due_date || '2026-12-31',
    fee_type: req.body.fee_type || { id: 1, name: 'General Fee' },
    standard: req.body.standard || { id: 5, name: 'Grade 10' },
    academic_year: req.body.academic_year || { id: 1, name: '2024-2025' },
    branch: req.body.branch || { id: 1, name: 'Main Campus (Central)' },
  };
  fees.push(newItem);
  return res.status(201).json(newItem);
}

function getFeeById(req, res) {
  const item = fees.find((f) => f.id === parseInt(req.params.id, 10));
  if (!item) return res.status(404).json({ detail: 'Not found.' });
  return res.json(item);
}

function updateFee(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = fees.findIndex((f) => f.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Not found.' });
  fees[index] = { ...fees[index], ...req.body };
  return res.json(fees[index]);
}

function deleteFee(req, res) {
  const id = parseInt(req.params.id, 10);
  fees = fees.filter((f) => f.id !== id);
  return res.status(204).send();
}

// Fee Types
function getFeeTypes(req, res) {
  return res.json(formatPaginatedResponse(req, feeTypes));
}

function createFeeType(req, res) {
  const newItem = {
    id: feeTypes.length + 1,
    name: req.body.name || 'New Fee Type',
    description: req.body.description || '',
    is_active: true,
  };
  feeTypes.push(newItem);
  return res.status(201).json(newItem);
}

function getFeeTypeById(req, res) {
  const item = feeTypes.find((f) => f.id === parseInt(req.params.id, 10));
  if (!item) return res.status(404).json({ detail: 'Not found.' });
  return res.json(item);
}

function updateFeeType(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = feeTypes.findIndex((f) => f.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Not found.' });
  feeTypes[index] = { ...feeTypes[index], ...req.body };
  return res.json(feeTypes[index]);
}

function deleteFeeType(req, res) {
  const id = parseInt(req.params.id, 10);
  feeTypes = feeTypes.filter((f) => f.id !== id);
  return res.status(204).send();
}

// Fee Analytics & Summaries
function getFeeDashboardAnalytics(req, res) {
  return res.json(mockFeeDashboardAnalytics);
}

function getTotalFeeSummary(req, res) {
  return res.json(formatPaginatedResponse(req, mockTotalFeeSummary));
}

function getFeeSummary(req, res) {
  return res.json(formatPaginatedResponse(req, mockFeeSummary));
}

function getFeePayments(req, res) {
  return res.json(formatPaginatedResponse(req, mockFeePayments));
}

function createFeePayment(req, res) {
  const { user_id, amount, payment_type, feetype, fee_id, payment_reference, remarks } = req.body;
  const paidNum = parseFloat(amount) || 0;
  const newPayment = {
    id: mockFeePayments.length + 1,
    user_id: parseInt(user_id, 10) || 7,
    students_name: req.body.students_name || req.body.student_name || 'Aarav Patel',
    identifier: req.body.identifier || 100245,
    standard: req.body.standard || 'Grade 10',
    feetype: feetype || 'Tuition Fee',
    payment_type: payment_type || 'Online / UPI',
    amount: paidNum,
    payment_reference: payment_reference || `TXN-${Date.now()}`,
    date: new Date().toISOString().split('T')[0],
    fee_id: fee_id || 1,
    remarks: remarks || 'Fee installment payment',
  };
  mockFeePayments.unshift(newPayment);

  // Update total fee summary for the student
  const studentSummary = mockTotalFeeSummary.find(
    (s) => s.id === parseInt(user_id, 10) || s.student_name === newPayment.students_name
  );
  if (studentSummary) {
    studentSummary.paid_amount += paidNum;
    studentSummary.pending_amount = Math.max(0, studentSummary.total_fee - studentSummary.paid_amount);
    studentSummary.due_amount = studentSummary.pending_amount;
    studentSummary.status = studentSummary.pending_amount === 0 ? 'paid' : 'partial';
    studentSummary.payment_status = studentSummary.status;
  }

  // Update fee summary
  const summaryItem = mockFeeSummary.find(
    (item) => item.fee?.id === fee_id || item.user?.id === parseInt(user_id, 10)
  );
  if (summaryItem) {
    summaryItem.total_paid += paidNum;
    summaryItem.total_amount_to_pay = Math.max(0, summaryItem.total_fee_amount - summaryItem.total_paid);
  }

  // Update fee dashboard analytics
  mockFeeDashboardAnalytics.total_payments += paidNum;
  mockFeeDashboardAnalytics.total_pending = Math.max(0, mockFeeDashboardAnalytics.total_pending - paidNum);
  mockFeeDashboardAnalytics.paid_amount = mockFeeDashboardAnalytics.total_payments.toLocaleString('en-IN');
  mockFeeDashboardAnalytics.pending_amount = mockFeeDashboardAnalytics.total_pending.toLocaleString('en-IN');

  return res.status(201).json(newPayment);
}

// Expenditures
function getExpenditures(req, res) {
  return res.json(formatPaginatedResponse(req, expenditures));
}

function createExpenditure(req, res) {
  const newItem = {
    id: expenditures.length + 1,
    expence_title: req.body.expence_title || req.body.title || 'General Expense',
    category: req.body.category || 'supplies',
    description: req.body.description || '',
    amount: String(req.body.amount || '0'),
    date: req.body.date || new Date().toISOString().split('T')[0],
    paid_to: req.body.paid_to || 'Vendor',
    payment_mode: req.body.payment_mode || 'cash',
    status: req.body.status || 'paid',
    branch: req.body.branch || 1,
    academic_year: req.body.academic_year || 1,
    created_at: new Date().toISOString(),
  };
  expenditures.unshift(newItem);
  return res.status(201).json(newItem);
}

function getExpenditureById(req, res) {
  const item = expenditures.find((e) => e.id === parseInt(req.params.id, 10));
  if (!item) return res.status(404).json({ detail: 'Not found.' });
  return res.json(item);
}

function updateExpenditure(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = expenditures.findIndex((e) => e.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Not found.' });
  expenditures[index] = { ...expenditures[index], ...req.body };
  return res.json(expenditures[index]);
}

function deleteExpenditure(req, res) {
  const id = parseInt(req.params.id, 10);
  expenditures = expenditures.filter((e) => e.id !== id);
  return res.status(204).send();
}

function getExpenditureSummary(req, res) {
  return res.json(mockExpenditureSummary);
}

// Salary Templates & Categories
function getSalaryTemplatesGrouped(req, res) {
  return res.json(salaryTemplates);
}

function createSalaryTemplate(req, res) {
  return res.status(201).json({ detail: 'Salary template created successfully.' });
}

function getSalaryCategories(req, res) {
  return res.json(formatPaginatedResponse(req, salaryCategories));
}

function createSalaryCategory(req, res) {
  const newItem = {
    id: salaryCategories.length + 1,
    name: req.body.name || 'New Allowance',
    is_deductible: !!req.body.is_deductible,
  };
  salaryCategories.push(newItem);
  return res.status(201).json(newItem);
}

function updateSalaryCategory(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = salaryCategories.findIndex((c) => c.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Not found.' });
  salaryCategories[index] = { ...salaryCategories[index], ...req.body };
  return res.json(salaryCategories[index]);
}

function deleteSalaryCategory(req, res) {
  const id = parseInt(req.params.id, 10);
  salaryCategories = salaryCategories.filter((c) => c.id !== id);
  return res.status(204).send();
}

// Payroll Records
let mockPayrollRecords = [
  {
    id: 1,
    staffName: 'John Smith',
    department: 'Mathematics',
    role: 'Teacher',
    basicSalary: 50000,
    deductions: 2000,
    bonus: 5000,
    netSalary: 53000,
    status: 'Paid',
    month: 'January 2026',
    payDate: '2026-01-31',
  },
  {
    id: 2,
    staffName: 'Emily Johnson',
    department: 'Physics',
    role: 'Head Teacher',
    basicSalary: 60000,
    deductions: 2500,
    bonus: 8000,
    netSalary: 65500,
    status: 'Pending',
    month: 'January 2026',
  },
  {
    id: 3,
    staffName: 'Michael Brown',
    department: 'Administration',
    role: 'Admin',
    basicSalary: 45000,
    deductions: 1500,
    bonus: 3000,
    netSalary: 46500,
    status: 'Paid',
    month: 'January 2026',
    payDate: '2026-01-30',
  },
  {
    id: 4,
    staffName: 'Priya Sharma',
    department: 'Mathematics',
    role: 'Teacher',
    basicSalary: 52000,
    deductions: 2200,
    bonus: 4000,
    netSalary: 53800,
    status: 'Paid',
    month: 'November 2026',
    payDate: '2026-11-20',
  },
  {
    id: 5,
    staffName: 'Sarah Johnson',
    department: 'Mathematics',
    role: 'Teacher',
    basicSalary: 45000,
    deductions: 5600,
    bonus: 27000,
    netSalary: 66400,
    status: 'Pending',
    month: 'November 2026',
  },
];

function getPayrollRecords(req, res) {
  let records = [...mockPayrollRecords];
  if (req.query.role && req.query.role !== 'All') {
    records = records.filter(r => r.role.toLowerCase() === req.query.role.toLowerCase());
  }
  if (req.query.month && req.query.month !== 'All') {
    records = records.filter(r => r.month.toLowerCase() === req.query.month.toLowerCase());
  }
  if (req.query.search) {
    const q = req.query.search.toLowerCase();
    records = records.filter(r => r.staffName.toLowerCase().includes(q) || r.department.toLowerCase().includes(q));
  }
  return res.json(formatPaginatedResponse(req, records));
}

function createPayrollRecord(req, res) {
  const basic = parseFloat(req.body.basicSalary) || 45000;
  const deductions = parseFloat(req.body.deductions) || 0;
  const bonus = parseFloat(req.body.bonus) || 0;
  const newItem = {
    id: mockPayrollRecords.length + 1,
    staffName: req.body.staffName || 'New Staff',
    department: req.body.department || 'General',
    role: req.body.role || 'Teacher',
    basicSalary: basic,
    deductions: deductions,
    bonus: bonus,
    netSalary: basic + bonus - deductions,
    status: req.body.status || 'Pending',
    month: req.body.month || 'November 2026',
    payDate: req.body.status === 'Paid' ? (req.body.payDate || new Date().toISOString().split('T')[0]) : undefined,
  };
  mockPayrollRecords.unshift(newItem);
  return res.status(201).json(newItem);
}

function updatePayrollRecord(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = mockPayrollRecords.findIndex(r => r.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Payroll record not found.' });
  mockPayrollRecords[index] = { ...mockPayrollRecords[index], ...req.body };
  if (req.body.status === 'Paid' && !mockPayrollRecords[index].payDate) {
    mockPayrollRecords[index].payDate = new Date().toISOString().split('T')[0];
  }
  return res.json(mockPayrollRecords[index]);
}

// Income Records
let mockIncomeRecords = [
  {
    id: 1,
    source: 'Student Tuition Fees',
    category: 'Tuition',
    amount: 450000,
    date: '2026-11-15',
    received_from: 'Class 10 Batch A',
    payment_mode: 'bank_transfer',
    status: 'received',
    description: 'Term 2 tuition fee collection installment',
  },
  {
    id: 2,
    source: 'Government STEM Education Grant',
    category: 'Grant',
    amount: 250000,
    date: '2026-11-10',
    received_from: 'Ministry of Education',
    payment_mode: 'bank_transfer',
    status: 'received',
    description: 'Special annual grant for high school physics & computer laboratories',
  },
  {
    id: 3,
    source: 'Cafeteria & Food Court Lease',
    category: 'Auxiliary',
    amount: 45000,
    date: '2026-11-05',
    received_from: 'Campus Catering Services',
    payment_mode: 'upi',
    status: 'received',
    description: 'Monthly commercial rental and utility revenue',
  },
  {
    id: 4,
    source: 'Alumni Endowment Donation',
    category: 'Donation',
    amount: 75000,
    date: '2026-11-01',
    received_from: 'Alumni Association Class of 2015',
    payment_mode: 'cheque',
    status: 'received',
    description: 'Annual scholarship endowment donation for underprivileged scholars',
  },
];

function getIncomeRecords(req, res) {
  let records = [...mockIncomeRecords];
  if (req.query.category && req.query.category !== 'all') {
    records = records.filter(r => r.category.toLowerCase() === req.query.category.toLowerCase());
  }
  if (req.query.search) {
    const q = req.query.search.toLowerCase();
    records = records.filter(r => r.source.toLowerCase().includes(q) || r.received_from.toLowerCase().includes(q));
  }
  return res.json(formatPaginatedResponse(req, records));
}

function createIncomeRecord(req, res) {
  const newItem = {
    id: mockIncomeRecords.length + 1,
    source: req.body.source || 'General Revenue',
    category: req.body.category || 'Other',
    amount: parseFloat(req.body.amount) || 0,
    date: req.body.date || new Date().toISOString().split('T')[0],
    received_from: req.body.received_from || 'Donor / Payer',
    payment_mode: req.body.payment_mode || 'bank_transfer',
    status: req.body.status || 'received',
    description: req.body.description || '',
  };
  mockIncomeRecords.unshift(newItem);
  return res.status(201).json(newItem);
}

// Money Requests
let mockMoneyRequests = [
  {
    id: 1,
    amount: 5000,
    reason: 'Laboratory Equipment Reagents',
    priority: 'High',
    status: 'Pending',
    requestDate: '2026-11-15',
  },
  {
    id: 2,
    amount: 2000,
    reason: 'Office & Examination Stationery Supplies',
    priority: 'Medium',
    status: 'Approved',
    requestDate: '2026-11-10',
    approverNotes: 'Approved for Q3 academic budget',
  },
  {
    id: 3,
    amount: 12000,
    reason: 'Sports Ground Maintenance & Netting',
    priority: 'Low',
    status: 'Pending',
    requestDate: '2026-11-12',
  },
];

function getMoneyRequests(req, res) {
  return res.json(formatPaginatedResponse(req, mockMoneyRequests));
}

function createMoneyRequest(req, res) {
  const newItem = {
    id: mockMoneyRequests.length + 1,
    amount: parseFloat(req.body.amount) || 1000,
    reason: req.body.reason || 'General Request',
    priority: req.body.priority || 'Medium',
    status: 'Pending',
    requestDate: new Date().toISOString().split('T')[0],
  };
  mockMoneyRequests.unshift(newItem);
  return res.status(201).json(newItem);
}

function updateMoneyRequest(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = mockMoneyRequests.findIndex(r => r.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Money request not found.' });
  mockMoneyRequests[index] = { ...mockMoneyRequests[index], ...req.body };
  return res.json(mockMoneyRequests[index]);
}

module.exports = {
  getFees,
  createFee,
  getFeeById,
  updateFee,
  deleteFee,
  getFeeTypes,
  createFeeType,
  getFeeTypeById,
  updateFeeType,
  deleteFeeType,
  getFeeDashboardAnalytics,
  getTotalFeeSummary,
  getFeeSummary,
  getFeePayments,
  createFeePayment,
  getExpenditures,
  createExpenditure,
  getExpenditureById,
  updateExpenditure,
  deleteExpenditure,
  getExpenditureSummary,
  getSalaryTemplatesGrouped,
  createSalaryTemplate,
  getSalaryCategories,
  createSalaryCategory,
  updateSalaryCategory,
  deleteSalaryCategory,
  getPayrollRecords,
  createPayrollRecord,
  updatePayrollRecord,
  getIncomeRecords,
  createIncomeRecord,
  getMoneyRequests,
  createMoneyRequest,
  updateMoneyRequest,
};
