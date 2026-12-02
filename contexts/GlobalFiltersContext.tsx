import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useBranches, useAcademicYears } from "@/hooks/useApi";
import { useAuth } from "@/contexts/AuthContext";

interface GlobalFilters {
  selectedBranch: number | null;
  selectedAcademicYear: number | null;
  setSelectedBranch: (branchId: number) => void;
  setSelectedAcademicYear: (yearId: number) => void;
  branches: any[];
  academicYears: any[];
  branchesLoading: boolean;
  academicYearsLoading: boolean;
}

type GlobalFiltersContextType = GlobalFilters & {
  selectedDepartment: number | null;
  setSelectedDepartment: (deptId: number | null) => void;
  selectedDay: string;
  setSelectedDay: (day: string) => void;
  selectedStandard: number | null;
  setSelectedStandard: (standardId: number | null) => void;
  selectedSection: number | null;
  setSelectedSection: (sectionId: number | null) => void;
  resetFilters: () => void;
};

const GlobalFiltersContext = createContext<GlobalFiltersContextType | undefined>(
  undefined,
);

export const useGlobalFilters = (): GlobalFiltersContextType => {
  const context = useContext(GlobalFiltersContext);
  if (!context) {
    return {
      selectedBranch: 1,
      setSelectedBranch: () => {},
      selectedAcademicYear: 1,
      setSelectedAcademicYear: () => {},
      branches: [],
      academicYears: [],
      branchesLoading: false,
      academicYearsLoading: false,
      selectedDepartment: null,
      setSelectedDepartment: () => {},
      selectedDay: '',
      setSelectedDay: () => {},
      selectedStandard: null,
      setSelectedStandard: () => {},
      selectedSection: null,
      setSelectedSection: () => {},
      resetFilters: () => {},
    };
  }
  return context;
};

interface GlobalFiltersProviderProps {
  children: ReactNode;
}

export const GlobalFiltersProvider: React.FC<GlobalFiltersProviderProps> = ({
  children,
}) => {
  const { user } = useAuth();
  const [selectedBranch, setSelectedBranchState] = useState<number>(1);
  const [selectedAcademicYear, setSelectedAcademicYearState] = useState<number>(1);
  const [selectedDepartment, setSelectedDepartment] = useState<number | null>(null);
  const [selectedDay, setSelectedDay] = useState<string>('');
  const [selectedStandard, setSelectedStandard] = useState<number | null>(null);
  const [selectedSection, setSelectedSection] = useState<number | null>(null);

  const isAuthenticated = Boolean(user);

  // Fetch branches and academic years only when authenticated
  const { data: rawBranches = [], loading: branchesLoading, refetch: refetchBranches } = useBranches(
    { is_active: true },
    isAuthenticated,
  );
  const { data: academicYears = [], loading: academicYearsLoading, refetch: refetchAcademicYears } =
    useAcademicYears(undefined, isAuthenticated);

  useEffect(() => {
    if (user?.id) {
      refetchBranches();
      refetchAcademicYears();
    }
  }, [user?.id, user?.organization?.id, refetchBranches, refetchAcademicYears]);

  // Multi-tenant organization & branch scoping
  const userOrgId = user?.organization?.id || (user as any)?.organisation?.id;
  const userBranchId = user?.branch?.id;
  const isBranchAdmin = user?.role === 'Branch Admin' || (!user?.is_superuser && user?.role === 'Admin' && userBranchId && userBranchId !== 99);

  const branches = useMemo(() => {
    if (!rawBranches || !Array.isArray(rawBranches)) return [];
    if (!userOrgId) return rawBranches;

    return rawBranches.filter((b: any) => {
      // Determine organization of branch
      const bOrg = b.organisation !== undefined
        ? (typeof b.organisation === 'object' ? b.organisation?.id : b.organisation)
        : (b.id === 3 || b.id === 99 || b.name?.toLowerCase().includes('south') || b.name?.toLowerCase().includes('b') ? 2 : 1);

      if (bOrg !== userOrgId) return false;

      // Branch Admin is strictly restricted to their assigned branch
      if (isBranchAdmin && userBranchId) {
        return b.id === userBranchId;
      }

      return true;
    });
  }, [rawBranches, userOrgId, userBranchId, isBranchAdmin]);

  // Load saved filters or apply strictly scoped defaults
  useEffect(() => {
    const loadAndSetFilters = async () => {
      try {
        const savedBranch = await AsyncStorage.getItem("global_selected_branch");
        const savedYear = await AsyncStorage.getItem("global_selected_academic_year");

        // Validate and apply branch
        if (branches.length > 0) {
          const parsedSaved = savedBranch ? parseInt(savedBranch, 10) : null;
          const isSavedValid = parsedSaved !== null && branches.some((b) => b.id === parsedSaved);

          if (isSavedValid) {
            setSelectedBranchState(parsedSaved!);
          } else {
            // Default to user's assigned branch or first branch in current organization
            const defaultBranchId = (userBranchId && branches.some((b) => b.id === userBranchId))
              ? userBranchId
              : branches[0].id;
            setSelectedBranchState(defaultBranchId);
            await AsyncStorage.setItem("global_selected_branch", defaultBranchId.toString());
          }
        } else {
          // Fallback if branches not yet loaded
          const fallbackId = userOrgId === 2 ? 3 : (userBranchId || 1);
          setSelectedBranchState(fallbackId);
        }

        // Validate and apply academic year
        if (academicYears.length > 0) {
          const parsedYear = savedYear ? parseInt(savedYear, 10) : null;
          if (parsedYear !== null && academicYears.some((y) => y.id === parsedYear)) {
            setSelectedAcademicYearState(parsedYear);
          } else {
            const defaultYear = academicYears[0].id;
            setSelectedAcademicYearState(defaultYear);
            await AsyncStorage.setItem("global_selected_academic_year", defaultYear.toString());
          }
        }
        // Invalidate departmental/class selections when switching organizations or branches
        setSelectedDepartment(null);
        setSelectedStandard(null);
        setSelectedSection(null);
      } catch (error) {
        console.error("Error loading or setting filters:", error);
      }
    };

    loadAndSetFilters();
  }, [branches, academicYears, userOrgId, userBranchId]);

  const setSelectedBranch = async (branchId: number | null) => {
    const id = branchId || (branches[0]?.id ?? 1);
    setSelectedBranchState(id);
    setSelectedDepartment(null);
    setSelectedStandard(null);
    setSelectedSection(null);
    try {
      await AsyncStorage.setItem("global_selected_branch", id.toString());
    } catch (error) {
      console.error("Error saving selected branch:", error);
    }
  };

  const setSelectedAcademicYear = async (yearId: number | null) => {
    const id = yearId || 1;
    setSelectedAcademicYearState(id);
    try {
      await AsyncStorage.setItem("global_selected_academic_year", id.toString());
    } catch (error) {
      console.error("Error saving selected academic year:", error);
    }
  };

  const resetFilters = () => {
    setSelectedDepartment(null);
    setSelectedDay('');
    setSelectedStandard(null);
    setSelectedSection(null);
    const defaultBranchId = (userBranchId && branches.some((b) => b.id === userBranchId))
      ? userBranchId
      : (branches[0]?.id ?? 1);
    setSelectedBranchState(defaultBranchId);
    const defaultYearId = academicYears[0]?.id ?? 1;
    setSelectedAcademicYearState(defaultYearId);
  };

  const value: GlobalFiltersContextType = {
    selectedBranch,
    selectedAcademicYear,
    setSelectedBranch,
    setSelectedAcademicYear,
    branches,
    academicYears,
    branchesLoading,
    academicYearsLoading,
    selectedDepartment,
    setSelectedDepartment,
    selectedDay,
    setSelectedDay,
    selectedStandard,
    setSelectedStandard,
    selectedSection,
    setSelectedSection,
    resetFilters,
  };

  return (
    <GlobalFiltersContext.Provider value={value}>
      {children}
    </GlobalFiltersContext.Provider>
  );
};
