import React, { useMemo, useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, usePathname } from "expo-router";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { resolveNavigation, NavigationSection, NavigationItem } from "@/authorization";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

interface SideDrawerProps {
  visible: boolean;
  onClose: () => void;
}

export const SideDrawer: React.FC<SideDrawerProps> = ({ visible, onClose }) => {
  const { colors } = useTheme();
  const { user, permissions, isLoading } = useAuth();
  const router = useRouter();
  const activeRoute = usePathname();
  const { width: windowWidth } = useWindowDimensions();
  const drawerWidth = Math.min(320, Math.max(260, Math.round(windowWidth * 0.84)));

  // Accordion expansion state for sections
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    'sec-dashboard': true,
    'sec-academics': true,
    'sec-exams': false,
    'sec-finance': false,
    'sec-tasks': false,
    'sec-leave': false,
    'sec-operations': false,
    'sec-hostel': false,
    'sec-personal': false,
  });

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  // Resolve authorized navigation sections dynamically
  const authorizedSections = useMemo(() => {
    if (!user) return [];
    return resolveNavigation({
      user,
      permissions,
      organizationId: user.organization?.id,
      branchId: user.branch?.id,
      canViewAllBranches: user.permissions?.canViewAllBranches || user.is_superuser,
    });
  }, [user, permissions]);

  // Auto-expand section containing active route
  useEffect(() => {
    if (!activeRoute || authorizedSections.length === 0) return;

    for (const section of authorizedSections) {
      const containsActive = section.items.some((item) => {
        if (item.route === activeRoute) return true;
        if (item.children?.some((child) => child.route === activeRoute)) return true;
        return false;
      });

      if (containsActive) {
        setExpandedSections((prev) => ({
          ...prev,
          [section.id]: true,
        }));
        break;
      }
    }
  }, [activeRoute, authorizedSections]);

  const handleNavigation = (route: string) => {
    router.push(route as any);
    onClose();
  };

  // Render an individual navigation item
  const renderItem = (item: NavigationItem, index: number) => {
    const isItemActive = activeRoute === item.route;
    const hasChildren = Boolean(item.children && item.children.length > 0);
    const isHeaderOnly = !item.route || item.route === '#';

    return (
      <View key={item.id || index}>
        <TouchableOpacity
          style={[
            styles.menuItem,
            { borderBottomColor: colors.border, backgroundColor: colors.surface },
            isItemActive && styles.activeMenuItem,
            isHeaderOnly && styles.groupHeaderItem,
          ]}
          onPress={() => {
            if (!isHeaderOnly && item.route) {
              handleNavigation(item.route);
            }
          }}
          activeOpacity={isHeaderOnly ? 1 : 0.7}
        >
          <View style={styles.menuItemContent}>
            {item.icon && (
              <MaterialIcons
                name={item.icon as any}
                size={isHeaderOnly ? 20 : 22}
                color={isItemActive ? colors.primary : colors.textPrimary}
                style={styles.menuIcon}
              />
            )}
            <Text
              style={[
                styles.menuTitle,
                { color: isItemActive ? colors.primary : colors.textPrimary },
                (isItemActive || isHeaderOnly) && { fontWeight: '700' },
              ]}
            >
              {item.title}
            </Text>
          </View>
          {!isHeaderOnly && (
            <Text style={[styles.chevron, { color: colors.textSecondary }]}>›</Text>
          )}
        </TouchableOpacity>

        {/* Child items if present */}
        {hasChildren && (
          <View style={[styles.submenu, { backgroundColor: colors.card }]}>
            {item.children!.map((child, childIdx) => {
              const isChildActive = activeRoute === child.route;
              return (
                <TouchableOpacity
                  key={child.id || childIdx}
                  style={[
                    styles.submenuItem,
                    isChildActive && styles.activeSubmenuItem,
                  ]}
                  onPress={() => handleNavigation(child.route)}
                >
                  {child.icon && (
                    <MaterialIcons
                      name={child.icon as any}
                      size={18}
                      color={isChildActive ? colors.primary : colors.textSecondary}
                      style={{ marginRight: 10 }}
                    />
                  )}
                  <Text
                    style={[
                      styles.submenuText,
                      { color: isChildActive ? colors.primary : colors.textSecondary },
                      isChildActive && { fontWeight: '700' },
                    ]}
                  >
                    {child.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    );
  };

  // Render a navigation section
  const renderSection = (section: NavigationSection) => {
    // If section has only 1-2 items, render flat without accordion
    const isAlwaysExpanded = section.id === 'sec-dashboard' || section.id === 'sec-academics';
    const isExpanded = isAlwaysExpanded || Boolean(expandedSections[section.id]);

    return (
      <View key={section.id} style={styles.section}>
        <TouchableOpacity
          style={[styles.sectionHeaderTouchable, { backgroundColor: colors.surface }]}
          onPress={() => toggleSection(section.id)}
          activeOpacity={isAlwaysExpanded ? 1 : 0.7}
          disabled={isAlwaysExpanded}
        >
          <Text style={[styles.sectionTitle, { color: colors.primary }]}>
            {section.title}
          </Text>
          {!isAlwaysExpanded && (
            <Text style={[styles.expandIcon, { color: colors.textSecondary }]}>
              {isExpanded ? "−" : "+"}
            </Text>
          )}
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.sectionContent}>
            {section.items.map((item, idx) => renderItem(item, idx))}
          </View>
        )}
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <SafeAreaView
          style={[styles.drawer, { width: drawerWidth, backgroundColor: colors.surface }]}
        >
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={styles.userInfo}>
              <View
                style={[styles.avatar, { backgroundColor: colors.primary }]}
              >
                <Text style={styles.avatarText}>
                  {user?.first_name?.charAt(0).toUpperCase() ||
                    user?.username?.charAt(0).toUpperCase() ||
                    user?.email?.charAt(0).toUpperCase() ||
                    "U"}
                </Text>
              </View>
              <View style={styles.userDetails}>
                <Text
                  style={[styles.userName, { color: colors.textPrimary }]}
                  numberOfLines={1}
                >
                  {user?.first_name
                    ? `${user.first_name} ${user.last_name || ''}`.trim()
                    : user?.username || "User"}
                </Text>
                <Text
                  style={[styles.userRole, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {user?.role || "Student"} • {user?.organization?.name || "Visionaries International"}
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={[styles.closeIcon, { color: colors.textPrimary }]}>
                ✕
              </Text>
            </TouchableOpacity>
          </View>

          {/* Menu Sections */}
          <ScrollView style={styles.menuContainer} showsVerticalScrollIndicator={false}>
            {isLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                  Loading permissions...
                </Text>
              </View>
            ) : authorizedSections.length > 0 ? (
              authorizedSections.map((section) => renderSection(section))
            ) : (
              <View style={styles.emptyContainer}>
                <MaterialIcons name="lock-outline" size={36} color={colors.textSecondary} />
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                  No navigation modules authorized for this role.
                </Text>
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
        <TouchableOpacity style={styles.backdrop} onPress={onClose} />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  drawer: {
    width: 320,
    height: "100%",
    elevation: 16,
    shadowColor: "#000",
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 2,
  },
  userRole: {
    fontSize: 13,
  },
  closeButton: {
    padding: 6,
  },
  closeIcon: {
    fontSize: 18,
    fontWeight: "bold",
  },
  menuContainer: {
    flex: 1,
  },
  section: {
    marginBottom: 4,
  },
  sectionHeaderTouchable: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  expandIcon: {
    fontSize: 16,
    fontWeight: "bold",
  },
  sectionContent: {},
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
  },
  menuItemContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  menuIcon: {
    marginRight: 14,
    width: 24,
    textAlign: "center",
  },
  menuTitle: {
    fontSize: 14,
    flex: 1,
    fontWeight: "500",
  },
  chevron: {
    fontSize: 16,
    fontWeight: "bold",
  },
  backdrop: {
    flex: 1,
  },
  submenu: {
    paddingLeft: 24,
  },
  submenuItem: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  submenuText: {
    fontSize: 13,
    fontWeight: "500",
  },
  activeMenuItem: {
    backgroundColor: "rgba(33, 150, 243, 0.08)",
  },
  activeSubmenuItem: {
    backgroundColor: "rgba(33, 150, 243, 0.12)",
  },
  groupHeaderItem: {
    paddingVertical: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.02)',
  },
  loadingContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 13,
    marginTop: 8,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 10,
  },
});
