/**
 * Navigation Resolver for VisionariesAI
 * Filters MASTER_NAVIGATION_CONFIG with deny-by-default logic
 * Returns only authorized sections and items for the authenticated user context
 */

import { MASTER_NAVIGATION_CONFIG } from './navigation-config';
import { NavigationItem, NavigationSection, Permission, UserSessionContext } from './types';

export interface ResolveNavigationOptions {
  user?: any;
  permissions?: Permission[] | string[];
  organizationId?: number;
  branchId?: number;
  branchIds?: number[];
  canViewAllBranches?: boolean;
}

export function resolveNavigation(options: ResolveNavigationOptions): NavigationSection[] {
  const {
    user,
    permissions = [],
    organizationId = user?.organization?.id || user?.organizationId || 1,
    branchId = user?.branch?.id || user?.branchId || 1,
    canViewAllBranches = user?.permissions?.canViewAllBranches || user?.is_superuser || false,
  } = options;

  // If no user context provided or not authenticated, deny all navigation
  if (!user && permissions.length === 0) {
    return [];
  }

  const userPermissions = new Set<string>((permissions || []).map((p) => String(p)));
  const userRole = (user?.role || '').toLowerCase().trim();
  const isSuperUser = Boolean(user?.is_superuser);

  const isItemAuthorized = (item: NavigationItem): boolean => {
    // Superusers have access to all items in their organization scope
    if (isSuperUser) {
      if (item.organizationScope && !item.organizationScope.includes(organizationId)) {
        return false;
      }
      return true;
    }

    // Role-level constraint
    if (item.roles && item.roles.length > 0) {
      const roleMatch = item.roles.some((r) => r.toLowerCase().trim() === userRole);
      if (!roleMatch) return false;
    }

    // Organization scope constraint
    if (item.organizationScope && item.organizationScope.length > 0) {
      if (!item.organizationScope.includes(organizationId)) return false;
    }

    // Branch scope constraint
    if (item.branchScope && item.branchScope.length > 0 && !canViewAllBranches) {
      if (!item.branchScope.includes(branchId)) return false;
    }

    // Grouping parent items with requiresChildren or route '#' defer authorization to their children
    if ((item.requiresChildren || item.route === '#') && item.children && item.children.length > 0) {
      return true;
    }

    // Deny-by-default: If requiredPermissions are defined, ALL must be held
    if (item.requiredPermissions && item.requiredPermissions.length > 0) {
      const hasAllPermissions = item.requiredPermissions.every((perm) => userPermissions.has(perm));
      if (!hasAllPermissions) return false;
    }

    return true;
  };

  const resolvedSections: NavigationSection[] = [];

  for (const section of MASTER_NAVIGATION_CONFIG) {
    // Section-level check
    if (section.roles && section.roles.length > 0) {
      if (!section.roles.some((r) => r.toLowerCase().trim() === userRole)) continue;
    }
    if (section.organizationScope && !section.organizationScope.includes(organizationId)) {
      continue;
    }
    if (section.requiredPermissions && section.requiredPermissions.length > 0) {
      const hasSectionPerm = section.requiredPermissions.some((perm) => userPermissions.has(perm));
      if (!hasSectionPerm && !isSuperUser) continue;
    }

    const authorizedItems: NavigationItem[] = [];

    for (const item of section.items) {
      if (!isItemAuthorized(item)) continue;

      let authorizedChildren = item.children;
      if (item.children && item.children.length > 0) {
        authorizedChildren = item.children.filter((child) => isItemAuthorized(child as any));
        // If an item has children defined, but no child is authorized,
        // and either requiresChildren is true or the parent itself has no route / route is '#', omit it
        if (authorizedChildren.length === 0 && (item.requiresChildren || !item.route || item.route === '#')) {
          continue;
        }
      }

      authorizedItems.push({
        ...item,
        children: authorizedChildren,
      });
    }

    // Automatically eliminate empty sections
    if (authorizedItems.length > 0) {
      resolvedSections.push({
        ...section,
        items: authorizedItems,
      });
    }
  }

  return resolvedSections;
}
