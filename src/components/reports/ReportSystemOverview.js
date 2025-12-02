"use client";
import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Button,
  Chip,
  Progress,
  Divider,
  Spinner,
} from "@heroui/react";
import apiClient from "@/lib/api/apiClient";

const ReportSystemOverview = ({ employeeId = null }) => {
  const [stats, setStats] = useState(null);
  const [overdue, setOverdue] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSystemOverview();
  }, [employeeId]);

  const fetchSystemOverview = async () => {
    try {
      setLoading(true);

      // Fetch assignment statistics
      const statsParams = employeeId ? `?employeeId=${employeeId}` : "";
      const statsResponse = await apiClient.get(
        `/api/report-assignments/stats${statsParams}`
      );

      // Fetch overdue assignments
      const overdueResponse = await apiClient.post(
        "/api/report-assignments/bulk",
        {
          action: "getOverdue",
          data: { limit: 10 },
        }
      );

      // Fetch upcoming assignments
      const upcomingResponse = await apiClient.post(
        "/api/report-assignments/bulk",
        {
          action: "getUpcoming",
          data: { daysAhead: 7, limit: 10 },
        }
      );

      if (statsResponse.data.success) setStats(statsResponse.data.data);
      if (overdueResponse.data.success) setOverdue(overdueResponse.data.data);
      if (upcomingResponse.data.success)
        setUpcoming(upcomingResponse.data.data);
    } catch (error) {
      console.error("Error fetching system overview:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  const overallCompletion = stats?.overview?.completionRate || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">
            {employeeId ? "Employee Report Overview" : "Report System Overview"}
          </h1>
          <p className="text-gray-600">
            Monitor assignment performance and submission statistics
          </p>
        </div>
        <Button color="primary" onPress={fetchSystemOverview} startContent="📈">
          Refresh Data
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardBody className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <span className="text-blue-600 text-xl">📄</span>
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Assignments</p>
                <p className="text-2xl font-bold">
                  {stats?.overview?.totalAssignments || 0}
                </p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <span className="text-green-600 text-xl">✅</span>
              </div>
              <div>
                <p className="text-sm text-gray-600">Active Assignments</p>
                <p className="text-2xl font-bold">
                  {stats?.overview?.activeAssignments || 0}
                </p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <span className="text-orange-600 text-xl">🕐</span>
              </div>
              <div>
                <p className="text-sm text-gray-600">Overdue</p>
                <p className="text-2xl font-bold text-orange-600">
                  {overdue.length}
                </p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <span className="text-purple-600 text-xl">📈</span>
              </div>
              <div>
                <p className="text-sm text-gray-600">Completion Rate</p>
                <p className="text-2xl font-bold">{overallCompletion}%</p>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Submission Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <h3 className="text-lg font-semibold">Submission Statistics</h3>
          </CardHeader>
          <CardBody>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">
                  Expected Submissions
                </span>
                <span className="font-semibold">
                  {stats?.submissions?.totalExpected || 0}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Completed</span>
                <span className="font-semibold text-green-600">
                  {stats?.submissions?.totalCompleted || 0}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Late Submissions</span>
                <span className="font-semibold text-orange-600">
                  {stats?.submissions?.totalLate || 0}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Missed</span>
                <span className="font-semibold text-red-600">
                  {stats?.submissions?.totalMissed || 0}
                </span>
              </div>

              <Divider />

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Overall Completion</span>
                  <span>{overallCompletion}%</span>
                </div>
                <Progress
                  value={overallCompletion}
                  color={
                    overallCompletion >= 80
                      ? "success"
                      : overallCompletion >= 60
                      ? "warning"
                      : "danger"
                  }
                  className="w-full"
                />
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <h3 className="text-lg font-semibold">Priority Distribution</h3>
          </CardHeader>
          <CardBody>
            <div className="space-y-3">
              {Object.entries(stats?.priorityDistribution || {}).map(
                ([priority, count]) => (
                  <div
                    key={priority}
                    className="flex justify-between items-center"
                  >
                    <div className="flex items-center gap-2">
                      <Chip
                        size="sm"
                        color={
                          priority === "urgent"
                            ? "danger"
                            : priority === "high"
                            ? "warning"
                            : priority === "medium"
                            ? "primary"
                            : "default"
                        }
                        variant="flat"
                      >
                        {priority}
                      </Chip>
                    </div>
                    <span className="font-semibold">{count}</span>
                  </div>
                )
              )}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Overdue and Upcoming */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Overdue Assignments */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center gap-2">
            <span className="text-red-500">⚠️</span>
            <h3 className="text-lg font-semibold text-red-600">
              Overdue Assignments
            </h3>
          </CardHeader>
          <CardBody>
            {overdue.length === 0 ? (
              <p className="text-gray-500 text-center py-4">
                No overdue assignments
              </p>
            ) : (
              <div className="space-y-3">
                {overdue.slice(0, 5).map((assignment) => (
                  <div
                    key={assignment._id}
                    className="border-l-4 border-red-500 pl-3"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium">
                          {assignment.reportTemplate.reportName}
                        </p>
                        <p className="text-sm text-gray-600">
                          {assignment.employee.firstName}{" "}
                          {assignment.employee.lastName}
                        </p>
                      </div>
                      <Chip size="sm" color="danger" variant="flat">
                        {assignment.stats?.nextDueDate
                          ? new Date(
                              assignment.stats.nextDueDate
                            ).toLocaleDateString()
                          : "Past due"}
                      </Chip>
                    </div>
                  </div>
                ))}
                {overdue.length > 5 && (
                  <p className="text-sm text-gray-500 text-center">
                    ... and {overdue.length - 5} more
                  </p>
                )}
              </div>
            )}
          </CardBody>
        </Card>

        {/* Upcoming Assignments */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center gap-2">
            <span className="text-blue-500">📅</span>
            <h3 className="text-lg font-semibold text-blue-600">
              Upcoming Assignments
            </h3>
          </CardHeader>
          <CardBody>
            {upcoming.length === 0 ? (
              <p className="text-gray-500 text-center py-4">
                No upcoming assignments
              </p>
            ) : (
              <div className="space-y-3">
                {upcoming.slice(0, 5).map((assignment) => (
                  <div
                    key={assignment._id}
                    className="border-l-4 border-blue-500 pl-3"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium">
                          {assignment.reportTemplate.reportName}
                        </p>
                        <p className="text-sm text-gray-600">
                          {assignment.employee.firstName}{" "}
                          {assignment.employee.lastName}
                        </p>
                      </div>
                      <Chip size="sm" color="primary" variant="flat">
                        {assignment.stats?.nextDueDate
                          ? new Date(
                              assignment.stats.nextDueDate
                            ).toLocaleDateString()
                          : "Due soon"}
                      </Chip>
                    </div>
                  </div>
                ))}
                {upcoming.length > 5 && (
                  <p className="text-sm text-gray-500 text-center">
                    ... and {upcoming.length - 5} more
                  </p>
                )}
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Schema Relationship Explanation */}
      <Card>
        <CardHeader>
          <h3 className="text-lg font-semibold">System Architecture</h3>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-blue-600 text-xl">📄</span>
              </div>
              <h4 className="font-semibold mb-2">Report Templates</h4>
              <p className="text-sm text-gray-600">
                Define the structure, questions, and validation rules for
                reports
              </p>
            </div>

            <div className="text-center p-4 border rounded-lg">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-green-600 text-xl">👥</span>
              </div>
              <h4 className="font-semibold mb-2">Report Assignments</h4>
              <p className="text-sm text-gray-600">
                Link employees to templates with schedules and tracking
              </p>
            </div>

            <div className="text-center p-4 border rounded-lg">
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-purple-600 text-xl">✅</span>
              </div>
              <h4 className="font-semibold mb-2">Report Responses</h4>
              <p className="text-sm text-gray-600">
                Store actual submissions from employees completing assigned
                reports
              </p>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

export default ReportSystemOverview;
