/**
 * Predefined Module Permissions for Mock Administrator
 * Grants full administrative privileges across all 48 screens & modules
 */

const mockModulePermissions = {
  roles: ['Admin', 'Staff', 'Superuser'],
  is_superuser: true,
  is_staff: true,
  modules: {
    dashboard: { view: true, export: true, manage: true },
    analytics: { view: true, export: true, filter: true },
    academics: { view: true, create: true, edit: true, delete: true },
    classes: { view: true, create: true, edit: true, delete: true },
    department: { view: true, create: true, edit: true, delete: true },
    attendance: { view: true, mark: true, edit: true, report: true },
    exams: { view: true, create: true, edit: true, publish: true, grade: true },
    finance: { view: true, create: true, edit: true, approve: true, export: true },
    hostel: { view: true, create: true, edit: true, allocate: true, checkout: true },
    inventory: { view: true, create: true, edit: true, delete: true, issue: true },
    stationery: { view: true, create: true, edit: true, delete: true },
    transport: { view: true, create: true, edit: true, dispatch: true },
    communication: { view: true, send: true, read: true, broadcast: true },
    events: { view: true, create: true, edit: true, delete: true, rsvp: true },
    notifications: { view: true, send: true, clear: true },
    settings: { view: true, edit: true, configure: true },
    users: { view: true, create: true, edit: true, delete: true, change_role: true },
    tasks: { view: true, create: true, edit: true, delete: true, grade: true },
    leave: { view: true, apply: true, approve: true, reject: true, configure: true },
    library: { view: true, create: true, edit: true, issue: true },
    sports: { view: true, create: true, edit: true, schedule: true },
    devices: { view: true, control: true, configure: true },
  },
};

module.exports = {
  mockModulePermissions,
};
