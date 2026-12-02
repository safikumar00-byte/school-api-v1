import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useGlobalFilters } from "@/contexts/GlobalFiltersContext";

interface GlobalFiltersProps {
  showInline?: boolean;
  compact?: boolean;
  showReset?: boolean;
  onReset?: () => void;
}

export const GlobalFilters: React.FC<GlobalFiltersProps> = ({
  showInline = false,
  compact = false,
  showReset = false,
  onReset,
}) => {
  const { colors } = useTheme();
  const {
    selectedBranch,
    selectedAcademicYear,
    setSelectedBranch,
    setSelectedAcademicYear,
    branches,
    academicYears,
    branchesLoading,
    academicYearsLoading,
    resetFilters,
  } = useGlobalFilters();

  const handleReset = () => {
    if (onReset) {
      onReset();
    } else {
      resetFilters();
    }
  };

  const handleSelectBranch = (branchId: number) => {
    try {
      setSelectedBranch(branchId);
      setBranchModalVisible(false);
    } catch (error) {
      console.error("Error selecting branch:", error);
      // Optionally, show user feedback about the error
    }
  };

  const handleSelectYear = (yearId: number) => {
    try {
      setSelectedAcademicYear(yearId);
      setYearModalVisible(false);
    } catch (error) {
      console.error("Error selecting academic year:", error);
      // Optionally, show user feedback about the error
    }
  };

  const [branchModalVisible, setBranchModalVisible] = useState(false);
  const [yearModalVisible, setYearModalVisible] = useState(false);

  const selectedBranchName =
    branches.find((b) => b.id === selectedBranch)?.name || "Select Branch";
  const selectedYearName =
    academicYears.find((y) => y.id === selectedAcademicYear)?.name ||
    "Select Year";

  const renderBranchModal = () => (
    <Modal
      visible={branchModalVisible}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setBranchModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[styles.modalContent, { backgroundColor: colors.surface }]}
        >
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Select Branch
            </Text>
            <TouchableOpacity
              onPress={() => setBranchModalVisible(false)}
              style={styles.closeButton}
            >
              <Text style={[styles.closeButtonText, { color: colors.primary }]}>
                ✕
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            {!branchesLoading && branches.length === 0 ? (
              <Text style={{ color: colors.textSecondary, textAlign: "center", padding: 16 }}>
                No branches available
              </Text>
            ) : (
              branches.map((branch) => (
                <TouchableOpacity
                  key={branch.id}
                  style={[
                    styles.modalItem,
                    {
                      backgroundColor:
                        selectedBranch === branch.id
                          ? colors.primary + "20"
                          : "transparent",
                      borderBottomColor: colors.border,
                    },
                  ]}
                  accessible
                  accessibilityRole="button"
                  accessibilityLabel={`Select ${branch.name}`}
                  onPress={() => handleSelectBranch(branch.id)}

                >
                  <Text
                    style={[
                      styles.modalItemText,
                      {
                        color:
                          selectedBranch === branch.id
                            ? colors.primary
                            : colors.textPrimary,
                        fontWeight:
                          selectedBranch === branch.id ? "bold" : "normal",
                      },
                    ]}
                  >
                    {branch.name}
                  </Text>
                  {selectedBranch === branch.id && (
                    <Text style={[styles.checkmark, { color: colors.primary }]}>
                      ✓
                    </Text>
                  )}
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  const renderYearModal = () => (
    <Modal
      visible={yearModalVisible}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setYearModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[styles.modalContent, { backgroundColor: colors.surface }]}
        >
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Select Academic Year
            </Text>
            <TouchableOpacity
              onPress={() => setYearModalVisible(false)}
              style={styles.closeButton}
            >
              <Text style={[styles.closeButtonText, { color: colors.primary }]}>
                ✕
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            {academicYearsLoading ? (
              <ActivityIndicator
                size="large"
                color={colors.primary}
                style={styles.loading}
              />
            ) : (
              academicYears.map((year) => (
                <TouchableOpacity
                  key={year.id}
                  style={[
                    styles.modalItem,
                    {
                      backgroundColor:
                        selectedAcademicYear === year.id
                          ? colors.primary + "20"
                          : "transparent",
                      borderBottomColor: colors.border,
                    },
                  ]}
                  accessible
                  accessibilityRole="button"
                  accessibilityLabel={`Select ${year.name}`}
                  onPress={() => handleSelectYear(year.id)}

                >
                  <Text
                    style={[
                      styles.modalItemText,
                      {
                        color:
                          selectedAcademicYear === year.id
                            ? colors.primary
                            : colors.textPrimary,
                        fontWeight:
                          selectedAcademicYear === year.id ? "bold" : "normal",
                      },
                    ]}
                  >
                    {year.name}
                  </Text>
                  {selectedAcademicYear === year.id && (
                    <Text style={[styles.checkmark, { color: colors.primary }]}>
                      ✓
                    </Text>
                  )}
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  if (showInline) {
    return (
      <View
        style={[styles.inlineContainer, compact && styles.compactContainer]}
      >
        <TouchableOpacity
          style={[
            styles.filterButton,
            compact && styles.compactFilterButton,
            { borderColor: colors.border, backgroundColor: colors.surface },
          ]}
          onPress={() => setBranchModalVisible(true)}
        >
          <Text
            style={[
              styles.filterButtonText,
              compact && styles.compactFilterButtonText,
              { color: colors.textPrimary },
            ]}
          >
            {compact ? selectedBranchName.split(" ")[0] : selectedBranchName}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            compact && styles.compactFilterButton,
            { borderColor: colors.border, backgroundColor: colors.surface },
          ]}
          onPress={() => setYearModalVisible(true)}
        >
          <Text
            style={[
              styles.filterButtonText,
              compact && styles.compactFilterButtonText,
              { color: colors.textPrimary },
            ]}
          >
            {compact ? selectedYearName.split("-")[0] : selectedYearName}
          </Text>
        </TouchableOpacity>

        {renderBranchModal()}
        {renderYearModal()}
      </View>
    );
  }

  // https://vai.dev.sms.visionariesai.com/api/sections/?branch=1
  // https://vai.dev.sms.visionariesai.com/api/academic-years/
  // https://vai.dev.sms.visionariesai.com/api/standards/?branch=1&academic_year=1

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <View style={styles.filtersRow}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>
          Filters:
        </Text>

        <TouchableOpacity
          style={[styles.filterButton, { borderColor: colors.border }]}
          onPress={() => setBranchModalVisible(true)}
        >
          <Text
            style={[styles.filterButtonText, { color: colors.textPrimary }]}
          >
            {selectedBranchName}
          </Text>
          <Text style={[styles.dropdownIcon, { color: colors.textSecondary }]}>
            ▼
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterButton, { borderColor: colors.border }]}
          onPress={() => setYearModalVisible(true)}
        >
          <Text
            style={[styles.filterButtonText, { color: colors.textPrimary }]}
          >
            {selectedYearName}
          </Text>
          <Text style={[styles.dropdownIcon, { color: colors.textSecondary }]}>
            ▼
          </Text>
        </TouchableOpacity>

        {(showReset || onReset) && (
          <TouchableOpacity
            style={[styles.resetButton, { borderColor: colors.border }]}
            onPress={handleReset}
            accessibilityRole="button"
            accessibilityLabel="Reset filters"
          >
            <Text style={[styles.resetButtonText, { color: colors.primary }]}>
              ↺ Reset
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {renderBranchModal()}
      {renderYearModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  inlineContainer: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  compactContainer: {
    gap: 4,
  },
  filtersRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
  },
  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 8,
    minWidth: 120,
  },
  compactFilterButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 60,
    borderRadius: 6,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: "500",
    flex: 1,
  },
  compactFilterButtonText: {
    fontSize: 12,
  },
  dropdownIcon: {
    fontSize: 10,
    marginLeft: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "88%",
    maxWidth: 480,
    maxHeight: "70%",
    borderRadius: 12,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(150, 150, 150, 0.2)",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
  },
  closeButton: {
    padding: 4,
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: "bold",
  },
  modalBody: {
    maxHeight: 300,
  },
  modalItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
  },
  modalItemText: {
    fontSize: 16,
    flex: 1,
  },
  checkmark: {
    fontSize: 16,
    fontWeight: "bold",
  },
  loading: {
    padding: 20,
  },
  resetButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  resetButtonText: {
    fontSize: 13,
    fontWeight: "600",
  },
});
