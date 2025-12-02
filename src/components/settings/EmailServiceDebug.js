// src/components/settings/EmailServiceDebug.js
"use client";
import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Button,
  Spinner,
  Code,
} from "@heroui/react";
import { RefreshCw, Bug } from "lucide-react";

export default function EmailServiceDebug() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [apiResponse, setApiResponse] = useState(null);

  const loadCompanies = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log("🔍 Fetching companies...");

      const response = await fetch("/api/setup/companies");
      const data = await response.json();

      console.log("📡 API Response:", data);

      setApiResponse(data);

      if (data.success && data.companies) {
        setCompanies(data.companies);
        console.log("✅ Companies loaded:", data.companies.length);
      } else {
        setError("API returned unsuccessful response");
        console.error("❌ API Error:", data);
      }
    } catch (error) {
      console.error("💥 Fetch Error:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanies();
  }, []);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <Bug className="w-5 h-5" />
              <h3 className="text-lg font-semibold">Email Service Debug</h3>
            </div>
            <Button
              size="sm"
              variant="flat"
              startContent={<RefreshCw className="h-4 w-4" />}
              onPress={loadCompanies}
              isLoading={loading}
            >
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          <div className="space-y-4">
            {/* Loading State */}
            {loading && (
              <div className="flex items-center gap-2">
                <Spinner size="sm" />
                <span>Loading companies...</span>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="p-3 bg-red-100 border border-red-300 rounded-lg">
                <p className="text-red-700 font-medium">Error: {error}</p>
              </div>
            )}

            {/* Success State */}
            {!loading && !error && (
              <div className="space-y-3">
                <div className="p-3 bg-green-100 border border-green-300 rounded-lg">
                  <p className="text-green-700 font-medium">
                    ✅ Found {companies.length} companies
                  </p>
                </div>

                {/* Raw API Response */}
                <div>
                  <h4 className="font-medium mb-2">Raw API Response:</h4>
                  <Code className="block p-3 bg-gray-100 rounded text-xs overflow-auto max-h-40">
                    {JSON.stringify(apiResponse, null, 2)}
                  </Code>
                </div>

                {/* Companies List */}
                <div>
                  <h4 className="font-medium mb-2">Parsed Companies:</h4>
                  <div className="space-y-2">
                    {companies.map((company, index) => (
                      <div
                        key={company._id || index}
                        className="p-3 border rounded-lg"
                      >
                        <p>
                          <strong>ID:</strong> {company._id}
                        </p>
                        <p>
                          <strong>Name:</strong> {company.companyName}
                        </p>
                        <p>
                          <strong>Email:</strong> {company.email || "N/A"}
                        </p>
                        <p>
                          <strong>Created:</strong>{" "}
                          {company.createdAt
                            ? new Date(company.createdAt).toLocaleDateString()
                            : "N/A"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
