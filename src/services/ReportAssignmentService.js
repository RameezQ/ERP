/**
 * Report Assignment Service
 * Handles the relationship between ReportAssignment and ReportResponse
 */

import ReportAssignment from "@/models/ReportAssignment";
import ReportResponse from "@/models/ReportResponse";

export class ReportAssignmentService {
  /**
   * Update assignment statistics when a new response is submitted
   */
  static async updateAssignmentStats(assignmentId, responseData = null) {
    try {
      const assignment = await ReportAssignment.findById(assignmentId);
      if (!assignment) {
        throw new Error("Assignment not found");
      }

      // Get all responses for this assignment
      const responses = await ReportResponse.find({
        assignmentId: assignmentId,
        status: "submitted",
        removed: { $ne: true },
      }).sort({ submittedAt: -1 });

      // Calculate statistics
      const stats = {
        completedSubmissions: responses.length,
        lastSubmissionAt:
          responses.length > 0 ? responses[0].submittedAt : null,
      };

      // Count late submissions (submitted after due time)
      let lateSubmissions = 0;
      responses.forEach((response) => {
        if (response.submittedAt && assignment.dueTime) {
          const submissionDate = new Date(response.submittedAt);
          const submissionTime =
            submissionDate.getHours() +
            ":" +
            String(submissionDate.getMinutes()).padStart(2, "0");

          if (submissionTime > assignment.dueTime) {
            lateSubmissions++;
          }
        }
      });

      stats.lateSubmissions = lateSubmissions;

      // Calculate expected submissions based on assignment duration
      const startDate = new Date(assignment.startDate);
      const endDate = assignment.endDate
        ? new Date(assignment.endDate)
        : new Date();
      const daysDifference = Math.ceil(
        (endDate - startDate) / (1000 * 60 * 60 * 24)
      );

      // Calculate based on frequency and days of week
      let expectedSubmissions = 0;
      switch (assignment.submissionFrequency) {
        case "daily":
          expectedSubmissions = Math.floor(
            daysDifference * (assignment.daysOfWeek.length / 7)
          );
          break;
        case "weekly":
          expectedSubmissions =
            Math.floor(daysDifference / 7) * assignment.daysOfWeek.length;
          break;
        case "biweekly":
          expectedSubmissions =
            Math.floor(daysDifference / 14) * assignment.daysOfWeek.length;
          break;
        case "monthly":
          expectedSubmissions =
            Math.floor(daysDifference / 30) * assignment.daysOfWeek.length;
          break;
      }

      stats.totalExpectedSubmissions = Math.max(expectedSubmissions, 0);
      stats.missedSubmissions = Math.max(
        stats.totalExpectedSubmissions - stats.completedSubmissions,
        0
      );

      // Calculate next due date
      stats.nextDueDate = assignment.calculateNextDueDate();

      // Update assignment with new stats
      assignment.stats = { ...assignment.stats, ...stats };
      await assignment.save();

      return assignment.stats;
    } catch (error) {
      console.error("Error updating assignment stats:", error);
      throw error;
    }
  }

  /**
   * Get assignment with response statistics
   */
  static async getAssignmentWithStats(assignmentId) {
    try {
      const assignment = await ReportAssignment.findById(assignmentId)
        .populate("employee", "firstName lastName employeeId department")
        .populate("reportTemplate", "reportName category description")
        .lean();

      if (!assignment) {
        throw new Error("Assignment not found");
      }

      // Get recent responses
      const recentResponses = await ReportResponse.find({
        assignmentId: assignmentId,
        status: "submitted",
        removed: { $ne: true },
      })
        .sort({ submittedAt: -1 })
        .limit(10)
        .select("submittedAt status completionPercentage timeSpent")
        .lean();

      // Calculate completion rate
      const completionRate =
        assignment.stats.totalExpectedSubmissions > 0
          ? (assignment.stats.completedSubmissions /
              assignment.stats.totalExpectedSubmissions) *
            100
          : 0;

      return {
        ...assignment,
        completionRate: Math.round(completionRate * 100) / 100,
        recentResponses,
      };
    } catch (error) {
      console.error("Error fetching assignment with stats:", error);
      throw error;
    }
  }

  /**
   * Create a response linked to an assignment
   */
  static async createAssignmentResponse(assignmentId, responseData) {
    try {
      const assignment = await ReportAssignment.findById(assignmentId);
      if (!assignment) {
        throw new Error("Assignment not found");
      }

      // Create response with assignment reference
      const response = new ReportResponse({
        ...responseData,
        templateId: assignment.reportTemplate,
        assignmentId: assignmentId,
        respondentId: assignment.employee,
      });

      const savedResponse = await response.save();

      // Update assignment statistics
      await this.updateAssignmentStats(assignmentId, savedResponse);

      return savedResponse;
    } catch (error) {
      console.error("Error creating assignment response:", error);
      throw error;
    }
  }

  /**
   * Get overdue assignments
   */
  static async getOverdueAssignments(companyId, limit = 50) {
    try {
      const now = new Date();

      const overdueAssignments = await ReportAssignment.find({
        company: companyId,
        status: "active",
        isDeleted: { $ne: true },
        "stats.nextDueDate": { $lt: now },
      })
        .populate("employee", "firstName lastName employeeId email")
        .populate("reportTemplate", "reportName category")
        .sort({ "stats.nextDueDate": 1 })
        .limit(limit)
        .lean();

      return overdueAssignments;
    } catch (error) {
      console.error("Error fetching overdue assignments:", error);
      throw error;
    }
  }

  /**
   * Get upcoming assignments (due in next few days)
   */
  static async getUpcomingAssignments(companyId, daysAhead = 7, limit = 50) {
    try {
      const now = new Date();
      const futureDate = new Date();
      futureDate.setDate(now.getDate() + daysAhead);

      const upcomingAssignments = await ReportAssignment.find({
        company: companyId,
        status: "active",
        isDeleted: { $ne: true },
        "stats.nextDueDate": {
          $gte: now,
          $lte: futureDate,
        },
      })
        .populate("employee", "firstName lastName employeeId email")
        .populate("reportTemplate", "reportName category")
        .sort({ "stats.nextDueDate": 1 })
        .limit(limit)
        .lean();

      return upcomingAssignments;
    } catch (error) {
      console.error("Error fetching upcoming assignments:", error);
      throw error;
    }
  }

  /**
   * Bulk update assignment statistics for a company
   */
  static async bulkUpdateStats(companyId) {
    try {
      const assignments = await ReportAssignment.find({
        company: companyId,
        status: "active",
        isDeleted: { $ne: true },
      });

      const updatePromises = assignments.map((assignment) =>
        this.updateAssignmentStats(assignment._id)
      );

      await Promise.all(updatePromises);

      return { updated: assignments.length };
    } catch (error) {
      console.error("Error bulk updating assignment stats:", error);
      throw error;
    }
  }
}

export default ReportAssignmentService;
