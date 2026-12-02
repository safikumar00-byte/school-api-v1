/**
 * Response Utility for Django REST Framework (DRF) style responses
 */

function formatPaginatedResponse(req, items = [], defaultLimit = 50) {
  const limit = parseInt(req.query.limit || req.query.page_size, 10) || defaultLimit;
  let offset = 0;
  if (req.query.offset !== undefined) {
    offset = parseInt(req.query.offset, 10) || 0;
  } else if (req.query.page !== undefined) {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    offset = (page - 1) * limit;
  }
  const total = items.length;

  const sliced = items.slice(offset, offset + limit);

  const protocol = req.protocol || 'http';
  const host = req.get('host') || 'localhost:8000';
  const baseUrl = `${protocol}://${host}${req.baseUrl}${req.path}`;

  const nextOffset = offset + limit;
  const next = nextOffset < total ? `${baseUrl}?limit=${limit}&offset=${nextOffset}` : null;
  const prevOffset = Math.max(0, offset - limit);
  const previous = offset > 0 ? `${baseUrl}?limit=${limit}&offset=${prevOffset}` : null;

  return {
    count: total,
    next,
    previous,
    results: sliced,
  };
}

/**
 * Enforces organization and branch isolation cleanly across mock controllers.
 */
function applyScopeFilter(req, items = [], branchField = 'branch') {
  let filtered = Array.isArray(items) ? [...items] : [];
  const orgId = req.user?.organization?.id || req.persona?.organization?.id;
  const isSuperuser = Boolean(req.user?.is_superuser);
  const userBranchId = req.user?.branch?.id;
  const canViewAllBranches = Boolean(req.user?.permissions?.canViewAllBranches);

  if (!isSuperuser && orgId) {
    filtered = filtered.filter((item) => {
      const bVal = item[branchField];
      const bId = bVal && typeof bVal === 'object' ? bVal.id : bVal;
      const itemOrg = item.organisation !== undefined ? item.organisation : (bId === 3 ? 2 : 1);
      return itemOrg === orgId;
    });
  }

  const queryBranch = req.query?.branch ? parseInt(req.query.branch, 10) : null;
  if (queryBranch && !isNaN(queryBranch)) {
    filtered = filtered.filter((item) => {
      const bVal = item[branchField];
      if (bVal === undefined || bVal === null) return true;
      const bId = typeof bVal === 'object' ? bVal.id : bVal;
      return bId === queryBranch;
    });
  } else if (!isSuperuser && !canViewAllBranches && userBranchId) {
    filtered = filtered.filter((item) => {
      const bVal = item[branchField];
      if (bVal === undefined || bVal === null) return true;
      const bId = typeof bVal === 'object' ? bVal.id : bVal;
      return bId === userBranchId;
    });
  }

  return filtered;
}

module.exports = {
  formatPaginatedResponse,
  applyScopeFilter,
};
