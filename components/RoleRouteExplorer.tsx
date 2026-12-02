/**
 * Role-Based Route Explorer Modal
 * Displays all accessible and restricted application screens for the selected persona
 * Allows direct route navigation with authorization awareness
 */

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MockPersonaConfig } from '@/contexts/mockPreviewBootstrap';

import { isRouteAuthorized, getPermissionsForRole, UserSessionContext } from '@/authorization';

export interface RouteDefinition {
  id: string;
  name: string;
  route: string;
  category: string;
  allowedRoles: string[]; // e.g. ['Admin', 'Teacher', 'Student', 'Parent', 'Accountant', 'Staff']
  description?: string;
}

export const APPLICATION_ROUTE_REGISTRY: RouteDefinition[] = [
  // Dashboard & Core
  { id: 'dash-main', name: 'Dashboard', route: '/', category: 'Dashboard & Core', allowedRoles: ['Admin', 'Teacher', 'Student', 'Parent', 'Accountant', 'Staff', 'Branch Admin', 'Org B Admin'] },
  { id: 'dash-events', name: 'Events Calendar', route: '/(tabs)/events', category: 'Dashboard & Core', allowedRoles: ['Admin', 'Teacher', 'Student', 'Parent', 'Accountant', 'Staff', 'Branch Admin', 'Org B Admin'] },
  { id: 'dash-notif', name: 'Notifications Feed', route: '/(tabs)/notifications', category: 'Dashboard & Core', allowedRoles: ['Admin', 'Teacher', 'Student', 'Parent', 'Accountant', 'Staff', 'Branch Admin', 'Org B Admin'] },
  { id: 'dash-explore', name: 'Explore & News', route: '/(tabs)/explore', category: 'Dashboard & Core', allowedRoles: ['Admin', 'Teacher', 'Student', 'Parent', 'Accountant', 'Staff', 'Branch Admin', 'Org B Admin'] },
  { id: 'dash-settings', name: 'Settings & Theme', route: '/(tabs)/settings', category: 'Dashboard & Core', allowedRoles: ['Admin', 'Teacher', 'Student', 'Parent', 'Accountant', 'Staff', 'Branch Admin', 'Org B Admin'] },
  { id: 'dash-analytics', name: 'Analytics Dashboard', route: '/(tabs)/analytics', category: 'Dashboard & Core', allowedRoles: ['Admin', 'Branch Admin', 'Accountant', 'Org B Admin'] },

  // Academics
  { id: 'acad-classes', name: 'Classes & Sections', route: '/classes', category: 'Academics', allowedRoles: ['Admin', 'Branch Admin', 'Teacher', 'Org B Admin'] },
  { id: 'acad-dept', name: 'Departments', route: '/department', category: 'Academics', allowedRoles: ['Admin', 'Branch Admin', 'Org B Admin'] },
  { id: 'acad-staff-tt', name: 'Staff Timetable', route: '/academics/staff-timetable', category: 'Academics', allowedRoles: ['Admin', 'Branch Admin', 'Teacher', 'Org B Admin'] },
  { id: 'acad-class-tt', name: 'Class Timetable', route: '/academics/class-timetable', category: 'Academics', allowedRoles: ['Admin', 'Branch Admin', 'Teacher', 'Student', 'Parent', 'Org B Admin'] },
  { id: 'acad-classroom', name: 'Classroom', route: '/academics/classroom', category: 'Academics', allowedRoles: ['Admin', 'Teacher', 'Student', 'Org B Admin'] },
  { id: 'acad-online', name: 'Online Classes', route: '/academics/online-class', category: 'Academics', allowedRoles: ['Admin', 'Teacher', 'Student', 'Org B Admin'] },
  { id: 'acad-marks', name: 'Student Marks Entry', route: '/academics/student-marks', category: 'Academics', allowedRoles: ['Admin', 'Teacher', 'Org B Admin'] },
  { id: 'acad-perf-std', name: 'Student Academic Performance', route: '/academics/student-performance', category: 'Academics', allowedRoles: ['Admin', 'Branch Admin', 'Teacher', 'Student', 'Parent', 'Org B Admin'] },
  { id: 'acad-perf-tch', name: 'Teacher Performance Analytics', route: '/academics/teacher-performance', category: 'Academics', allowedRoles: ['Admin', 'Branch Admin', 'Org B Admin'] },

  // Attendance
  { id: 'att-dash', name: 'Attendance Dashboard', route: '/attendance-dashboard', category: 'Attendance', allowedRoles: ['Admin', 'Branch Admin', 'Teacher', 'Accountant', 'Org B Admin'] },
  { id: 'att-std', name: 'Student Attendance Marking', route: '/academics/student-attendance', category: 'Attendance', allowedRoles: ['Admin', 'Branch Admin', 'Teacher', 'Org B Admin'] },
  { id: 'att-stf', name: 'Staff Attendance Tracking', route: '/academics/staff-attendance', category: 'Attendance', allowedRoles: ['Admin', 'Branch Admin', 'Org B Admin'] },

  // Examinations
  { id: 'exam-sched', name: 'Exam Scheduling', route: '/exams/schedule-exam', category: 'Examinations', allowedRoles: ['Admin', 'Branch Admin', 'Teacher', 'Org B Admin'] },
  { id: 'exam-qbank', name: 'Question Bank Creator', route: '/exams/create-question', category: 'Examinations', allowedRoles: ['Admin', 'Teacher', 'Org B Admin'] },
  { id: 'exam-tt', name: 'Student Exam Timetable', route: '/exams/student-exam-timetable', category: 'Examinations', allowedRoles: ['Admin', 'Teacher', 'Student', 'Parent', 'Org B Admin'] },
  { id: 'exam-analytics', name: 'Student Marks Analytics', route: '/exams/student-marks-analytics', category: 'Examinations', allowedRoles: ['Admin', 'Branch Admin', 'Teacher', 'Org B Admin'] },
  { id: 'exam-gradebook', name: 'Student Marks Gradebook', route: '/exams/student-marks-table', category: 'Examinations', allowedRoles: ['Admin', 'Teacher', 'Org B Admin'] },

  // Finance & Payroll
  { id: 'fin-exp-dash', name: 'Expenses Analytics Dashboard', route: '/finance/expenses-dashboard', category: 'Finance & Payroll', allowedRoles: ['Admin', 'Accountant', 'Org B Admin'] },
  { id: 'fin-inc-dash', name: 'Income Analytics Dashboard', route: '/finance/income-dashboard', category: 'Finance & Payroll', allowedRoles: ['Admin', 'Accountant', 'Org B Admin'] },
  { id: 'fin-fee-analytics', name: 'Student Fee Analytics', route: '/finance/student-fee-analytics', category: 'Finance & Payroll', allowedRoles: ['Admin', 'Branch Admin', 'Accountant', 'Org B Admin'] },
  { id: 'fin-fee-list', name: 'Student Fee Ledger & Dues', route: '/finance/student-fee-list', category: 'Finance & Payroll', allowedRoles: ['Admin', 'Branch Admin', 'Accountant', 'Parent', 'Org B Admin'] },
  { id: 'fin-fee-details', name: 'Student Fee Details', route: '/finance/student-fee-details', category: 'Finance & Payroll', allowedRoles: ['Admin', 'Accountant', 'Parent', 'Student', 'Org B Admin'] },
  { id: 'fin-fee-struct', name: 'Student Fee Structure Plan', route: '/finance/student-fee-structure', category: 'Finance & Payroll', allowedRoles: ['Admin', 'Accountant', 'Org B Admin'] },
  { id: 'fin-salary', name: 'Staff Salary Templates', route: '/finance/salary-templates', category: 'Finance & Payroll', allowedRoles: ['Admin', 'Accountant', 'Org B Admin'] },
  { id: 'fin-school-exp', name: 'School Expenditure Log', route: '/finance/school-expenditure', category: 'Finance & Payroll', allowedRoles: ['Admin', 'Accountant', 'Org B Admin'] },
  { id: 'fin-payroll', name: 'Staff Payroll Ledger', route: '/finance/staff-payroll', category: 'Finance & Payroll', allowedRoles: ['Admin', 'Accountant', 'Org B Admin'] },
  { id: 'fin-wallet', name: 'Student Wallet', route: '/wallet', category: 'Finance & Payroll', allowedRoles: ['Admin', 'Student', 'Parent', 'Org B Admin'] },

  // Leave Management
  { id: 'leave-req', name: 'Leave Requests & Approvals', route: '/leave/leave-requests', category: 'Leave Management', allowedRoles: ['Admin', 'Branch Admin', 'Teacher', 'Accountant', 'Staff', 'Org B Admin'] },
  { id: 'leave-quota', name: 'Annual Leave Quota', route: '/leave/leave-quota', category: 'Leave Management', allowedRoles: ['Admin', 'Branch Admin', 'Teacher', 'Accountant', 'Staff', 'Org B Admin'] },
  { id: 'leave-cal', name: 'Academic Holiday Calendar', route: '/leave/holiday-calendar', category: 'Leave Management', allowedRoles: ['Admin', 'Teacher', 'Student', 'Parent', 'Accountant', 'Staff', 'Branch Admin', 'Org B Admin'] },

  // Inventory
  { id: 'inv-dash', name: 'Inventory Analytics Dashboard', route: '/inventory-dashboard', category: 'Inventory', allowedRoles: ['Admin', 'Branch Admin', 'Accountant', 'Staff', 'Org B Admin'] },
  { id: 'inv-catalog', name: 'Inventory Item Catalog', route: '/inventory', category: 'Inventory', allowedRoles: ['Admin', 'Branch Admin', 'Staff', 'Org B Admin'] },

  // Tasks & Workflow
  { id: 'task-board', name: 'Task Board & Management', route: '/tasks/task-list', category: 'Tasks & Workflow', allowedRoles: ['Admin', 'Branch Admin', 'Teacher', 'Staff', 'Org B Admin'] },
  { id: 'task-form', name: 'Add/Edit Task Form', route: '/tasks/add-edit-task', category: 'Tasks & Workflow', allowedRoles: ['Admin', 'Branch Admin', 'Teacher', 'Staff', 'Org B Admin'] },
  { id: 'task-sub', name: 'Task Submissions Review', route: '/tasks/task-submissions', category: 'Tasks & Workflow', allowedRoles: ['Admin', 'Branch Admin', 'Teacher', 'Staff', 'Org B Admin'] },
  { id: 'task-mine', name: 'My Personal Tasks', route: '/my-tasks', category: 'Tasks & Workflow', allowedRoles: ['Admin', 'Teacher', 'Student', 'Staff', 'Branch Admin', 'Accountant', 'Org B Admin'] },

  // Personal & Campus Life
  { id: 'pers-rewards', name: 'My Rewards & Leaderboard', route: '/my-rewards', category: 'Personal & Campus Life', allowedRoles: ['Student', 'Teacher', 'Admin', 'Org B Admin'] },
  { id: 'pers-timesheet', name: 'Weekly Timesheet Log', route: '/timesheet', category: 'Personal & Campus Life', allowedRoles: ['Teacher', 'Staff', 'Accountant', 'Admin', 'Branch Admin', 'Org B Admin'] },
  { id: 'pers-emp-perf', name: 'Employee KPI Performance', route: '/my-performance/employee', category: 'Personal & Campus Life', allowedRoles: ['Admin', 'Branch Admin', 'Teacher', 'Staff', 'Org B Admin'] },
  { id: 'pers-task-perf', name: 'Task Completion Performance', route: '/my-performance/task', category: 'Personal & Campus Life', allowedRoles: ['Admin', 'Staff', 'Teacher', 'Org B Admin'] },
  { id: 'pers-food', name: 'Food Court & Canteen', route: '/foodcourt', category: 'Personal & Campus Life', allowedRoles: ['Admin', 'Teacher', 'Student', 'Staff', 'Parent', 'Branch Admin', 'Accountant', 'Org B Admin'] },
  { id: 'pers-hostel', name: 'Hostel Rooms Allocation', route: '/hostel/hostel-rooms', category: 'Personal & Campus Life', allowedRoles: ['Admin', 'Student', 'Staff', 'Org B Admin'] },
  { id: 'pers-trans', name: 'Transport Fleet & Routes', route: '/transport', category: 'Personal & Campus Life', allowedRoles: ['Admin', 'Branch Admin', 'Parent', 'Staff', 'Org B Admin'] },
  { id: 'pers-sports', name: 'Sports Tournaments & Teams', route: '/sports', category: 'Personal & Campus Life', allowedRoles: ['Admin', 'Teacher', 'Student', 'Staff', 'Parent', 'Branch Admin', 'Accountant', 'Org B Admin'] },
  { id: 'pers-support', name: 'Helpdesk & Support', route: '/support', category: 'Personal & Campus Life', allowedRoles: ['Admin', 'Teacher', 'Student', 'Staff', 'Parent', 'Branch Admin', 'Accountant', 'Org B Admin'] },
  { id: 'pers-chat', name: 'Messaging & Chat', route: '/chat', category: 'Personal & Campus Life', allowedRoles: ['Admin', 'Teacher', 'Student', 'Staff', 'Parent', 'Branch Admin', 'Accountant', 'Org B Admin'] },

  // Administration
  { id: 'admin-users', name: 'User Directory & Roles', route: '/users', category: 'Administration', allowedRoles: ['Admin', 'Branch Admin', 'Org B Admin'] },
];

interface RoleRouteExplorerProps {
  visible: boolean;
  onClose: () => void;
  persona: MockPersonaConfig;
  onSelectRoute?: (route: string) => void;
}

export const RoleRouteExplorer: React.FC<RoleRouteExplorerProps> = ({
  visible,
  onClose,
  persona,
  onSelectRoute,
}) => {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = useMemo(() => {
    const cats = Array.from(new Set(APPLICATION_ROUTE_REGISTRY.map((r) => r.category)));
    return ['All', ...cats];
  }, []);

  const personaRole = persona.role;

  const isRoutePermitted = (routeDef: RouteDefinition): boolean => {
    if (persona.is_superuser || persona.id === 'admin') return true;
    const context: UserSessionContext = {
      id: persona.id,
      email: persona.email,
      username: persona.id,
      role: persona.role,
      is_superuser: persona.is_superuser || persona.id === 'admin',
      is_staff: persona.is_staff || false,
      organizationId: persona.organization.id,
      branchId: persona.branch.id,
      permissions: getPermissionsForRole(persona.id),
    };
    return isRouteAuthorized(routeDef.route, context).authorized;
  };

  const filteredRoutes = useMemo(() => {
    return APPLICATION_ROUTE_REGISTRY.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.route.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [searchQuery, selectedCategory]);

  const stats = useMemo(() => {
    const permitted = APPLICATION_ROUTE_REGISTRY.filter(isRoutePermitted).length;
    return {
      total: APPLICATION_ROUTE_REGISTRY.length,
      permitted,
      restricted: APPLICATION_ROUTE_REGISTRY.length - permitted,
    };
  }, [persona]);

  const handleNavigate = (routeDef: RouteDefinition) => {
    const permitted = isRoutePermitted(routeDef);
    if (!permitted) {
      Alert.alert(
        'Access Restricted',
        `The role "${persona.title} (${persona.role})" does not have permission to access "${routeDef.name}".\n\nAllowed roles: ${routeDef.allowedRoles.join(', ')}`
      );
      return;
    }

    onClose();
    if (onSelectRoute) {
      onSelectRoute(routeDef.route);
    } else {
      router.push(routeDef.route as any);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <Text style={styles.badgeEmoji}>{persona.badge.split(' ')[0]}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.headerTitle}>Route Explorer</Text>
                <Text style={styles.headerSubtitle}>
                  {persona.name} • <Text style={styles.roleHighlight}>{persona.title}</Text>
                </Text>
              </View>
              <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Persona Meta & Permissions Banner */}
            <View style={styles.metaBanner}>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>ORGANIZATION</Text>
                <Text style={styles.metaValue} numberOfLines={1}>{persona.organization.name}</Text>
              </View>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>BRANCH</Text>
                <Text style={styles.metaValue} numberOfLines={1}>{persona.branch.name}</Text>
              </View>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>LANDING ROUTE</Text>
                <Text style={[styles.metaValue, { color: '#38BDF8' }]}>
                  {(persona as any).defaultLandingRoute || '/'}
                </Text>
              </View>
            </View>

            {/* Stats Bar */}
            <View style={styles.statsBar}>
              <View style={styles.statPillGreen}>
                <Text style={styles.statTextGreen}>✓ {stats.permitted} Permitted</Text>
              </View>
              <View style={styles.statPillGray}>
                <Text style={styles.statTextGray}>🔒 {stats.restricted} Restricted</Text>
              </View>
              <Text style={styles.statTotal}>Total: {stats.total} Screens</Text>
            </View>

            {/* Search Input */}
            <TextInput
              style={styles.searchInput}
              placeholder="Filter by screen name or /route..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />

            {/* Category Filter Pills */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.catPill, selectedCategory === cat && styles.catPillActive]}
                  onPress={() => setSelectedCategory(cat)}
                >
                  <Text style={[styles.catPillText, selectedCategory === cat && styles.catPillTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Route List */}
          <ScrollView style={styles.routeList} showsVerticalScrollIndicator={false}>
            {filteredRoutes.map((item) => {
              const permitted = isRoutePermitted(item);
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.routeCard, !permitted && styles.routeCardRestricted]}
                  onPress={() => handleNavigate(item)}
                  activeOpacity={0.7}
                >
                  <View style={styles.routeCardHeader}>
                    <Text style={[styles.routeName, !permitted && styles.routeNameRestricted]}>
                      {item.name}
                    </Text>
                    <View style={permitted ? styles.permBadgeGreen : styles.permBadgeGray}>
                      <Text style={permitted ? styles.permTextGreen : styles.permTextGray}>
                        {permitted ? 'PERMITTED' : 'RESTRICTED'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.routePath}>{item.route}</Text>
                  <View style={styles.routeFooter}>
                    <Text style={styles.routeCategory}>{item.category}</Text>
                    <Text style={styles.actionPrompt}>
                      {permitted ? 'Open Screen →' : '🔒 Requires higher role'}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#0F172A',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    minHeight: '65%',
    display: 'flex',
    flexDirection: 'column',
    borderColor: '#334155',
    borderWidth: 1,
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  badgeEmoji: {
    fontSize: 28,
    marginRight: 10,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#F8FAFC',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
  },
  roleHighlight: {
    color: '#38BDF8',
    fontWeight: '600',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: '#94A3B8',
    fontSize: 16,
    fontWeight: 'bold',
  },
  metaBanner: {
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    justifyContent: 'space-between',
  },
  metaItem: {
    flex: 1,
    paddingHorizontal: 4,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  metaValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  statPillGreen: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  statTextGreen: {
    color: '#34D399',
    fontSize: 12,
    fontWeight: '700',
  },
  statPillGray: {
    backgroundColor: 'rgba(148, 163, 184, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statTextGray: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  statTotal: {
    marginLeft: 'auto',
    fontSize: 12,
    color: '#64748B',
  },
  searchInput: {
    backgroundColor: '#1E293B',
    borderRadius: 8,
    height: 40,
    paddingHorizontal: 12,
    color: '#F8FAFC',
    fontSize: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  categoryScroll: {
    flexDirection: 'row',
  },
  catPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#1E293B',
    marginRight: 6,
  },
  catPillActive: {
    backgroundColor: '#0284C7',
  },
  catPillText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '500',
  },
  catPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  routeList: {
    flex: 1,
    padding: 16,
  },
  routeCard: {
    backgroundColor: '#1E293B',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
    borderColor: '#334155',
    borderWidth: 1,
  },
  routeCardRestricted: {
    opacity: 0.65,
    borderLeftColor: '#64748B',
  },
  routeCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  routeName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F8FAFC',
    flex: 1,
  },
  routeNameRestricted: {
    color: '#94A3B8',
  },
  permBadgeGreen: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  permTextGreen: {
    color: '#34D399',
    fontSize: 10,
    fontWeight: 'bold',
  },
  permBadgeGray: {
    backgroundColor: 'rgba(100, 116, 139, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  permTextGray: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: 'bold',
  },
  routePath: {
    fontSize: 12,
    color: '#38BDF8',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    marginBottom: 8,
  },
  routeFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  routeCategory: {
    fontSize: 11,
    color: '#64748B',
  },
  actionPrompt: {
    fontSize: 12,
    color: '#38BDF8',
    fontWeight: '600',
  },
});
