/**
 * API Request Interceptor
 * Automatically adds selectedCompanyIds to all API requests
 */

let globalSelectedCompanyIds = [];

export function setGlobalSelectedCompanyIds(companyIds) {
  globalSelectedCompanyIds = companyIds || [];
}

export function getGlobalSelectedCompanyIds() {
  return globalSelectedCompanyIds;
}

export function enhancedFetch(url, options = {}) {
  const enhancedOptions = { ...options };

  enhancedOptions.headers = {
    ...enhancedOptions.headers,
    "Content-Type": "application/json",
  };

  if (globalSelectedCompanyIds.length > 0) {
    const headerValue = JSON.stringify(globalSelectedCompanyIds);
    enhancedOptions.headers["x-selected-company-ids"] = headerValue;
    console.log("✅ Added x-selected-company-ids header:", headerValue);
  } else {
    console.log("⚠️ No company IDs to add to header");
  }

  console.log("🔍 Final headers:", enhancedOptions.headers);

  if (enhancedOptions.body && typeof enhancedOptions.body === "object") {
    enhancedOptions.body = JSON.stringify(enhancedOptions.body);
  }

  return fetch(url, enhancedOptions);
}
