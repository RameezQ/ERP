/**
 * Example: How to use selectedCompanyIds in your API routes
 *
 * This file demonstrates how to extract and use the selectedCompanyIds
 * that are automatically sent with each request
 */

import { getSelectedCompanyIds, buildCompanyFilter } from "@/lib/apiHelpers";

// Example 1: Simple usage - Get selected company IDs
export async function GET(request) {
  const selectedCompanyIds = getSelectedCompanyIds(request);

  // Now you can use selectedCompanyIds in your query
  const employees = await Employee.find({
    companyId: { $in: selectedCompanyIds },
  });

  return Response.json(employees);
}

// Example 2: Using the helper to build filter
export async function GET_EXAMPLE_2(request) {
  const companyFilter = buildCompanyFilter(request);

  // This automatically creates the right filter:
  // If 1 company: { companyId: "id" }
  // If multiple: { companyId: { $in: ["id1", "id2"] } }
  const data = await YourModel.find({
    ...companyFilter,
    // your other filters
  });

  return Response.json(data);
}

// Example 3: Manual check
export async function GET_EXAMPLE_3(request) {
  const selectedCompanyIds = getSelectedCompanyIds(request);

  if (selectedCompanyIds.length === 0) {
    return Response.json({ error: "No companies selected" }, { status: 400 });
  }

  // Use it in aggregation
  const pipeline = [
    {
      $match: {
        companyId: { $in: selectedCompanyIds },
      },
    },
    // ... rest of pipeline
  ];

  const result = await YourModel.aggregate(pipeline);
  return Response.json(result);
}
