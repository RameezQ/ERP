"use client";

import React from "react";
import { Card, CardBody, CardHeader, Chip, Divider } from "@heroui/react";
import { Clock, User, FileEdit } from "lucide-react";

export default function PayslipChangelog({ changelog = [] }) {
  if (!changelog || changelog.length === 0) {
    return (
      <Card className="w-full">
        <CardBody className="text-center py-8 text-gray-500">
          <FileEdit className="w-12 h-12 mx-auto mb-2 opacity-30" />
          <p>No change history available</p>
        </CardBody>
      </Card>
    );
  }

  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <Card className="w-full">
      <CardHeader className="flex gap-3">
        <FileEdit className="w-5 h-5 text-blue-600" />
        <div className="flex flex-col">
          <p className="text-md font-semibold">Change History</p>
          <p className="text-small text-gray-500">
            {changelog.length} {changelog.length === 1 ? "change" : "changes"}{" "}
            recorded
          </p>
        </div>
      </CardHeader>
      <Divider />
      <CardBody className="gap-4">
        {changelog
          .slice()
          .reverse()
          .map((entry, idx) => (
            <div
              key={entry._id || idx}
              className="border-l-4 border-blue-400 pl-4 py-2 bg-gray-50 rounded-r-lg"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-gray-600" />
                  <span className="font-medium text-sm">
                    {entry.userName || "Unknown User"}
                  </span>
                  <Chip size="sm" variant="flat" color="primary">
                    {entry.action || "updated"}
                  </Chip>
                </div>
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <Clock className="w-3 h-3" />
                  <span>{formatDate(entry.timestamp)}</span>
                </div>
              </div>

              {entry.summary && (
                <div className="text-sm text-gray-700 mb-2 bg-white p-2 rounded border border-gray-200">
                  {entry.summary}
                </div>
              )}

              {entry.changes && Object.keys(entry.changes).length > 0 && (
                <div className="mt-2 space-y-1">
                  {Object.entries(entry.changes).map(([field, change]) => (
                    <div
                      key={field}
                      className="text-xs bg-white p-2 rounded border border-gray-200"
                    >
                      <span className="font-semibold text-gray-700 capitalize">
                        {field}:
                      </span>
                      {change.from !== undefined && change.to !== undefined ? (
                        <div className="mt-1 flex items-center gap-2">
                          <span className="text-red-600 line-through">
                            {typeof change.from === "object"
                              ? JSON.stringify(change.from)
                              : change.from}
                          </span>
                          <span className="text-gray-400">→</span>
                          <span className="text-green-600 font-medium">
                            {typeof change.to === "object"
                              ? JSON.stringify(change.to)
                              : change.to}
                          </span>
                        </div>
                      ) : (
                        <pre className="text-xs mt-1 bg-gray-100 p-2 rounded overflow-x-auto">
                          {JSON.stringify(change, null, 2)}
                        </pre>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
      </CardBody>
    </Card>
  );
}
