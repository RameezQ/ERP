/**
 * API Helper to extract selectedCompanyIds from request headers
 * Use this in your API routes to get the selected company IDs
 */

export function getSelectedCompanyIds(request) {
  try {
    const header = request.headers.get("x-selected-company-ids");
    if (header) {
      const companyIds = JSON.parse(header);
      return Array.isArray(companyIds) ? companyIds : [];
    }
  } catch (error) {
    console.error("Error parsing selectedCompanyIds:", error);
  }
  return [];
}
export const toStr = (v) => (v === undefined || v === null ? "" : String(v));
export function buildCompanyFilter(request, fieldName = "company") {
  const selectedCompanyIds = getSelectedCompanyIds(request);

  if (selectedCompanyIds.length === 0) {
    return {};
  }

  if (selectedCompanyIds.length === 1) {
    return { [fieldName]: selectedCompanyIds[0] };
  }

  return { [fieldName]: { $in: selectedCompanyIds } };
}
