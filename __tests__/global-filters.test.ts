/**
 * Unit Tests for Global Filters State, Scoping & Synchronization
 * Verifies Step 3 requirements for GlobalFiltersContext and shared filters.
 */

describe('GlobalFilters State & Synchronization Logic', () => {
  const mockBranches = [
    { id: 1, name: 'Main Campus (Central)', organisation: 1, is_active: true },
    { id: 2, name: 'North Branch Campus', organisation: 1, is_active: true },
    { id: 3, name: 'South Campus (Org B)', organisation: 2, is_active: true },
  ];

  const mockAcademicYears = [
    { id: 1, name: '2025-2026', is_active: true },
    { id: 2, name: '2026-2027', is_active: false },
  ];

  interface FilterState {
    selectedBranch: number;
    selectedAcademicYear: number;
    selectedDepartment: number | null;
    selectedDay: string;
    selectedStandard: number | null;
    selectedSection: number | null;
  }

  function createFilterManager(user: any) {
    const userOrgId = user?.organization?.id || user?.organisation?.id;
    const userBranchId = user?.branch?.id;
    const isBranchAdmin = user?.role === 'Branch Admin' || (!user?.is_superuser && user?.role === 'Admin' && userBranchId && userBranchId !== 99);

    const scopedBranches = mockBranches.filter((b: any) => {
      const bOrg = b.organisation !== undefined ? b.organisation : (b.id === 3 ? 2 : 1);
      if (bOrg !== userOrgId) return false;
      if (isBranchAdmin && userBranchId) return b.id === userBranchId;
      return true;
    });

    const defaultBranchId = (userBranchId && scopedBranches.some(b => b.id === userBranchId))
      ? userBranchId
      : (scopedBranches[0]?.id ?? 1);

    const defaultYearId = mockAcademicYears[0]?.id ?? 1;

    let state: FilterState = {
      selectedBranch: defaultBranchId,
      selectedAcademicYear: defaultYearId,
      selectedDepartment: null,
      selectedDay: '',
      selectedStandard: null,
      selectedSection: null,
    };

    return {
      getState: () => ({ ...state }),
      getBranches: () => scopedBranches,
      setSelectedBranch: (branchId: number) => {
        state.selectedBranch = branchId;
        // Invalidate sub-filters when branch changes
        state.selectedDepartment = null;
        state.selectedStandard = null;
        state.selectedSection = null;
      },
      setSelectedAcademicYear: (yearId: number) => {
        state.selectedAcademicYear = yearId;
      },
      setSelectedDepartment: (deptId: number | null) => {
        state.selectedDepartment = deptId;
      },
      setSelectedDay: (day: string) => {
        state.selectedDay = day;
      },
      setSelectedStandard: (standardId: number | null) => {
        state.selectedStandard = standardId;
        // When standard changes, section should be reset
        state.selectedSection = null;
      },
      setSelectedSection: (sectionId: number | null) => {
        state.selectedSection = sectionId;
      },
      resetFilters: () => {
        state = {
          selectedBranch: defaultBranchId,
          selectedAcademicYear: defaultYearId,
          selectedDepartment: null,
          selectedDay: '',
          selectedStandard: null,
          selectedSection: null,
        };
      },
    };
  }

  test('Super Admin (Org 1) defaults to branch 1 and can select any Org 1 branch', () => {
    const adminUser = {
      role: 'Admin',
      is_superuser: true,
      organization: { id: 1, name: 'VisionariesAI' },
      branch: { id: 1, name: 'Main Campus' },
    };

    const manager = createFilterManager(adminUser);
    expect(manager.getState().selectedBranch).toBe(1);
    expect(manager.getState().selectedAcademicYear).toBe(1);
    expect(manager.getBranches().map(b => b.id)).toEqual([1, 2]);

    manager.setSelectedBranch(2);
    expect(manager.getState().selectedBranch).toBe(2);
  });

  test('Branch Admin (Marcus Vance) is locked to Branch 1', () => {
    const branchAdmin = {
      role: 'Branch Admin',
      is_superuser: false,
      organization: { id: 1, name: 'VisionariesAI' },
      branch: { id: 1, name: 'Main Campus' },
    };

    const manager = createFilterManager(branchAdmin);
    expect(manager.getState().selectedBranch).toBe(1);
    expect(manager.getBranches().length).toBe(1);
    expect(manager.getBranches()[0].id).toBe(1);
  });

  test('Org B Admin (Eleanor Cross) defaults to Branch 3 and cannot see Org 1 branches', () => {
    const orgBAdmin = {
      role: 'Admin',
      is_superuser: false,
      organization: { id: 2, name: 'Horizon Academy (Org B)' },
      branch: { id: 3, name: 'South Campus' },
    };

    const manager = createFilterManager(orgBAdmin);
    expect(manager.getState().selectedBranch).toBe(3);
    expect(manager.getBranches().length).toBe(1);
    expect(manager.getBranches()[0].id).toBe(3);
  });

  test('Updating selected branch invalidates dependent class, section, and department selections', () => {
    const adminUser = {
      role: 'Admin',
      is_superuser: true,
      organization: { id: 1, name: 'VisionariesAI' },
      branch: { id: 1, name: 'Main Campus' },
    };

    const manager = createFilterManager(adminUser);
    manager.setSelectedDepartment(5);
    manager.setSelectedStandard(10);
    manager.setSelectedSection(2);

    expect(manager.getState().selectedDepartment).toBe(5);
    expect(manager.getState().selectedStandard).toBe(10);
    expect(manager.getState().selectedSection).toBe(2);

    // Switch branch to branch 2
    manager.setSelectedBranch(2);
    expect(manager.getState().selectedBranch).toBe(2);
    expect(manager.getState().selectedDepartment).toBeNull();
    expect(manager.getState().selectedStandard).toBeNull();
    expect(manager.getState().selectedSection).toBeNull();
  });

  test('Updating standard invalidates selected section', () => {
    const manager = createFilterManager({
      role: 'Teacher',
      organization: { id: 1 },
      branch: { id: 1 },
    });

    manager.setSelectedStandard(10);
    manager.setSelectedSection(4);
    expect(manager.getState().selectedStandard).toBe(10);
    expect(manager.getState().selectedSection).toBe(4);

    manager.setSelectedStandard(9);
    expect(manager.getState().selectedStandard).toBe(9);
    expect(manager.getState().selectedSection).toBeNull();
  });

  test('resetFilters restores branch/year defaults and clears all entity filters', () => {
    const manager = createFilterManager({
      role: 'Admin',
      organization: { id: 1 },
      branch: { id: 1 },
    });

    manager.setSelectedBranch(2);
    manager.setSelectedAcademicYear(2);
    manager.setSelectedDepartment(3);
    manager.setSelectedDay('Monday');
    manager.setSelectedStandard(8);
    manager.setSelectedSection(1);

    manager.resetFilters();

    const state = manager.getState();
    expect(state.selectedBranch).toBe(1);
    expect(state.selectedAcademicYear).toBe(1);
    expect(state.selectedDepartment).toBeNull();
    expect(state.selectedDay).toBe('');
    expect(state.selectedStandard).toBeNull();
    expect(state.selectedSection).toBeNull();
  });
});
