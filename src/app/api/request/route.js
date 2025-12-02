import Request from "@/models/Request";
import User from "@/models/User";
import HrSetting from "@/models/hrSetting";
import Team from "@/models/Team";
import RequestHierarchy from "@/models/RequestHierarchy";
import LeaveType from "@/models/LeaveType";
import LeaveBalance from "@/models/LeaveBalance";
import { requestStatus } from "@/utils/Enums";
import { dbConnect } from "@/lib/dbConnect";
import notificationService from "@/services/notificationService";
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Department from "@/models/Department";

export async function POST(req) {
  await dbConnect();

  try {
    const body = await req.json();
    console.log(body, body.category, "body request");

    // Helper: build approver plan and resolved approvers for this request
    async function buildApproversForRequest(category, employeeId) {
      try {
        const planDoc = await RequestHierarchy.findOne({
          requestType: category,
          removed: false,
        })
          .sort({ createdAt: -1 })
          .lean();
        const hierarchyApproverPlan = Array.isArray(planDoc?.approvers)
          ? planDoc.approvers.map((a) => ({
              type: a.type,
              refId: a.refId,
              scope: a.scope,
              order: a.order || 1,
              needApproval: a.needApproval, // Include needApproval info
            }))
          : [];

        // Resolve approvers to concrete user IDs, in order
        const employee = await User.findById(employeeId)
          .select("department reportsTo")
          .lean();
        const resolved = [];
        const pushUser = (id) => {
          if (!id) return;
          const s = String(id);
          if (!resolved.some((x) => String(x.userId) === s))
            resolved.push({ userId: id });
        };

        // Build approverPlan: add reportsTo entry first, then hierarchy entries
        const approverPlan = [];

        console.log("hierarchyApproverPlan:", hierarchyApproverPlan);
        for (const a of hierarchyApproverPlan) {
          if (!a || !a.type) continue;
          if (a.type === "user") {
            pushUser(a.refId);
            approverPlan.push({
              type: a.type,
              refId: a.refId,
              scope: a.scope,
              order: a.order || 1,
              needApproval: a.needApproval !== false, // Preserve needApproval
            });
          } else if (a.type === "departmentHead") {
            console.log("employee department", employee.department);
            // Attempt to resolve to department manager
            if (employee?.department) {
              const dept = await User.findOne({
                _id: employee._id,
              })
                .select("reportsTo")
                .lean();
              console.log("find Hod", dept);
              if (dept?.reportsTo.length > 0) {
                pushUser(dept.reportsTo[0]);
                approverPlan.push({
                  type: a.type,
                  refId: dept.reportsTo[0],
                  scope: a.scope,
                  order: a.order || 1,
                  needApproval: a.needApproval !== false, // Preserve needApproval
                });
              } else {
                console.warn(
                  `⚠️  Department ${employee.department} found but has no HOD assigned (hod is missing)`
                );
                // Still add to approverPlan but without refId for tracking
                approverPlan.push({
                  type: a.type,
                  refId: null,
                  scope: a.scope,
                  order: a.order || 1,
                  needApproval: a.needApproval !== false,
                  warning: "No HOD assigned to department",
                });
              }
            } else {
              console.warn(
                `⚠️  Employee ${employeeId} has no department assigned`
              );
            }
          } else if (a.type === "team" && a.refId) {
            const team = await Team.findById(a.refId)
              .select("leads members")
              .lean();
            if (team) {
              if (a.scope === "hod") {
                (team.leads || []).forEach((l) => pushUser(l?.userId));
              } else {
                (team.leads || []).forEach((l) => pushUser(l?.userId));
                (team.members || []).forEach((m) => pushUser(m?.userId));
              }
              approverPlan.push({
                type: a.type,
                refId: a.refId,
                scope: a.scope,
                order: a.order || 1,
                needApproval: a.needApproval !== false, // Preserve needApproval
              });
            }
          }
        }
        console.log("✅ Final approverPlan:", approverPlan);
        console.log("✅ Final resolved approvers (user IDs):", resolved);

        // Create approvals array with needApproval mapping
        const approvalsWithNeedApproval = resolved.map((approver) => {
          // Find the corresponding approverPlan entry to get needApproval
          const planEntry = approverPlan.find(
            (plan) => String(plan.refId) === String(approver.userId)
          );

          return {
            userId: approver.userId,
            status: "PENDING",
            needApproval: planEntry?.needApproval !== false, // Default to true if not found
          };
        });

        return { approverPlan, approvers: resolved, approvalsWithNeedApproval };
      } catch (e) {
        console.error("Failed to build approvers:", e);
        return { approverPlan: [], approvers: [] };
      }
    }

    if (body.category === "resignation") {
      // Check for existing pending or approved resignation requests
      const existingResignation = await Request.findOne({
        employee: body.employee,
        category: "resignation",
        status: { $in: ["pending", "approved"] },
      }).lean();

      if (existingResignation) {
        return NextResponse.json(
          {
            success: false,
            message: `A ${existingResignation.status} resignation request already exists. Please cancel the existing request first if you want to submit a new one.`,
            existingRequest: {
              id: existingResignation._id,
              status: existingResignation.status,
              lastDay: existingResignation.details?.lastDay
                ? new Date(existingResignation.details.lastDay).toDateString()
                : "N/A",
            },
          },
          { status: 409 } // Conflict status code
        );
      }

      // Create Request with resignation details embedded
      const { approvalsWithNeedApproval } = await buildApproversForRequest(
        body.category,
        body.employee
      );
      const request = await Request.create({
        employee: body.employee,
        category: body.category,
        status: body.status || requestStatus.PENDING,
        details: {
          department: body.department,
          joinDate: new Date(body.joinDate),
          lastDay: new Date(body.lastDay),
          noticePeriodEnd: new Date(body.noticePeriodEnd),
          type: body.type,
          reason: body.reason,
        },
        isReviewed: false,
        approvals: approvalsWithNeedApproval || [],
      });

      // Notify approvers about the new resignation request
      try {
        const employeeDoc = await User.findById(body.employee)
          .select("firstName lastName company")
          .lean();
        const receivers = (approvalsWithNeedApproval || [])
          .map((a) => a.userId)
          .filter(Boolean);
        if (receivers.length) {
          const methods = [];
          if (body?.reminderSettings?.email) methods.push("email");
          if (
            body?.reminderSettings?.inApp ??
            body?.reminderSettings?.in_app ??
            true
          )
            methods.push("in_app");
          if (body?.reminderSettings?.whatsapp) methods.push("whatsapp");

          const fullName = `${employeeDoc?.firstName || ""} ${
            employeeDoc?.lastName || ""
          }`.trim();
          const title = "New Resignation Request";
          const message = `${
            fullName || "An employee"
          } submitted a resignation request (Last Day: ${new Date(
            body.lastDay
          ).toDateString()}).`;

          await notificationService.saveByMethod({
            sender: body.employee,
            receivers,
            category: "requests",
            title,
            message,
            type: "info",
            link: `/requests/${request._id}`,
            companyId: employeeDoc?.company,
          });
        }
      } catch (e) {
        console.error("Resignation notification error:", e);
      }

      return NextResponse.json(
        {
          success: true,
          message: "Resignation request created successfully",
          request,
        },
        { status: 201 }
      );
    }

    if (body.category === "leave") {
      console.log("category found");

      // Normalize attachment to a string URL, if provided
      const attachment =
        typeof body.attachment === "object" && body.attachment !== null
          ? body.attachment.url
          : body.attachment || "";

      // Get leave type details if type is an ObjectId
      let leaveTypeDetails = null;
      if (body.type && mongoose.Types.ObjectId.isValid(body.type)) {
        leaveTypeDetails = await LeaveType.findById(body.type).lean();
      }

      // Enforce policy: medical document required for sick leave > 2 days
      try {
        const leaveTypeTitle =
          leaveTypeDetails?.title?.toLowerCase() ||
          String(body.type).toLowerCase();
        if (leaveTypeTitle === "sick" && body.startDate && body.endDate) {
          const start = new Date(body.startDate);
          const end = new Date(body.endDate);
          if (!isNaN(start) && !isNaN(end)) {
            let days = (end - start) / (1000 * 60 * 60 * 24) + 1;
            if (body.lastDayType === "half") days -= 0.5;
            if (days > 2 && (!attachment || !String(attachment).trim())) {
              return NextResponse.json(
                {
                  success: false,
                  message:
                    "Medical document required for sick leave over 2 days",
                },
                { status: 400 }
              );
            }
          }
        }
      } catch (e) {
        console.error("Leave policy validation error:", e);
      }

      // Validate dates before creating to avoid Date(0) from null/undefined
      const start = body.startDate ? new Date(body.startDate) : null;
      const end = body.endDate ? new Date(body.endDate) : null;
      if (!start || isNaN(start) || !end || isNaN(end)) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Start date and end date are required and must be valid dates",
          },
          { status: 400 }
        );
      }

      // Check for existing leave requests with overlapping dates
      const existingRequest = await Request.findOne({
        employee: body.employee,
        category: "leave",
        status: { $in: ["pending", "approved"] }, // Don't allow overlapping with pending or approved requests
        $and: [
          {
            $or: [
              // Case 1: New request start date is within existing request period
              {
                "details.startDate": { $lte: start },
                "details.endDate": { $gte: start },
              },
              // Case 2: New request end date is within existing request period
              {
                "details.startDate": { $lte: end },
                "details.endDate": { $gte: end },
              },
              // Case 3: New request completely encompasses existing request
              {
                "details.startDate": { $gte: start },
                "details.endDate": { $lte: end },
              },
              // Case 4: Existing request completely encompasses new request
              {
                "details.startDate": { $lte: start },
                "details.endDate": { $gte: end },
              },
            ],
          },
        ],
      }).lean();

      if (existingRequest) {
        const existingStartDate = new Date(
          existingRequest.details.startDate
        ).toDateString();
        const existingEndDate = new Date(
          existingRequest.details.endDate
        ).toDateString();
        return NextResponse.json(
          {
            success: false,
            message: `A ${existingRequest.status} leave request already exists for overlapping dates (${existingStartDate} - ${existingEndDate}). Please cancel or modify the existing request first.`,
            existingRequest: {
              id: existingRequest._id,
              status: existingRequest.status,
              startDate: existingStartDate,
              endDate: existingEndDate,
            },
          },
          { status: 409 } // Conflict status code
        );
      }

      // Get approvers for the request
      const { approvalsWithNeedApproval } = await buildApproversForRequest(
        body.category,
        body.employee
      );

      // Create Request with leave details embedded
      const request = await Request.create({
        employee: body.employee,
        category: body.category,
        status: body.status || requestStatus.PENDING,
        details: {
          type: body.type,
          startDate: start,
          endDate: end,
          lastDayType: body.lastDayType,
          lastHalf: body.lastHalf || undefined,
          reason: body.reason,
          attachment,
        },
        isReviewed: false,
        approvals: approvalsWithNeedApproval || [],
      });
      console.log("saved Data 12", request);

      // Initialize leave balance for employee if it doesn't exist
      try {
        await LeaveBalance.getOrCreateBalance(
          body.employee,
          new Date().getFullYear()
        );
        console.log(
          "✅ Leave balance initialized/verified for employee:",
          body.employee
        );
      } catch (balanceError) {
        console.error("⚠️  Error initializing leave balance:", balanceError);
        // Continue even if balance initialization fails
      }
      // Notify approvers about the new leave request
      try {
        const employeeDoc = await User.findById(body.employee)
          .select("firstName lastName company")
          .lean();
        const receivers = (approvalsWithNeedApproval || [])
          .map((a) => a.userId)
          .filter(Boolean);
        if (receivers.length) {
          const fullName = `${employeeDoc?.firstName || ""} ${
            employeeDoc?.lastName || ""
          }`.trim();
          const title = "New Leave Request";
          const message = `${
            fullName || "An employee"
          } submitted a leave request (${new Date(
            start
          ).toDateString()} - ${new Date(end).toDateString()}).`;

          await notificationService.saveByMethod({
            sender: body.employee,
            receivers,
            category: "requests",
            title,
            message,
            type: "info",
            link: `/requests/${request._id}`,
            companyId: employeeDoc?.company,
          });
        }
      } catch (e) {
        // Do not block the request creation on notification failures
        console.error("Leave notification error:", e);
      }

      return NextResponse.json(
        {
          success: true,
          message: "Leave request created successfully",
          request,
        },
        { status: 201 }
      );
    }

    if (body.category === "advance") {
      // Validate request window: 15th–25th of current month
      const reqDate = body.dateOfRequest
        ? new Date(body.dateOfRequest)
        : new Date();
      const day = reqDate.getDate();
      if (false && (day < 15 || day > 25)) {
        return NextResponse.json(
          {
            success: false,
            message: "Advance requests are allowed only from 15th to 25th.",
          },
          { status: 400 }
        );
      }

      // Load user to compute signature and organizational info
      const user = await User.findById(body.employee).select(
        "signature department designation company grossSalary"
      );
      const employeeAcknowledgmentUrl = user?.signature || "";
      const department = body.department || user?.department || null;
      const designation = body.designation || user?.designation || null;
      // Validate against Advance policy from HR settings
      let startDay = 15;
      let endDay = 25;
      let capType = "percent";
      let capValue = 30; // if percent: %, if fixed: Rs.
      let policyEnabled = true;
      let minMonthsBetweenAdvances = 0;
      if (user?.company) {
        const settings = await HrSetting.findOne({
          company: user.company,
          isActive: true,
        }).lean();
        if (settings?.advancePolicy) {
          policyEnabled = settings.advancePolicy.enabled ?? true;
          startDay = Number(settings.advancePolicy.startDay ?? 15);
          endDay = Number(settings.advancePolicy.endDay ?? 25);
          capType =
            settings.advancePolicy.capType ??
            (settings.advancePolicy.maxAmount != null ? "fixed" : "percent");
          capValue = Number(
            settings.advancePolicy.capValue ??
              settings.advancePolicy.maxAmount ??
              0
          );
          minMonthsBetweenAdvances = Number(
            settings.advancePolicy.minMonthsBetweenAdvances ?? 2
          );
        }
      }
      if (policyEnabled) {
        const d = reqDate.getDate();
        if (d < startDay || d > endDay) {
          return NextResponse.json(
            {
              success: false,
              message:
                "Advance requests are allowed only from " +
                startDay +
                " to " +
                endDay +
                ".",
            },
            { status: 400 }
          );
        }
        let allowed = 0;
        if (capType === "percent") {
          const gross = Number(user?.grossSalary || 0);
          allowed = Math.floor((gross * capValue) / 100);
        } else if (capType === "fixed") {
          allowed = capValue;
        }
        if (allowed > 0 && Number(body.requestedAmount) > allowed) {
          return NextResponse.json(
            {
              success: false,
              message:
                "Requested amount exceeds max policy amount (Rs. " +
                allowed +
                ").",
            },
            { status: 400 }
          );
        }
      }
      // Enforce waiting period between advances, if configured
      if (policyEnabled && minMonthsBetweenAdvances > 0) {
        const lastAdvance = await Request.findOne({
          employee: body.employee,
          category: "advance",
          status: "APPROVED",
        })
          .sort({
            // Prefer disbursement date when available
            dateOfDisbursement: -1,
            hrApprovedAt: -1,
            ceoApprovedAt: -1,
            createdAt: -1,
          })
          .lean();

        if (lastAdvance) {
          const baseDate =
            lastAdvance?.dateOfDisbursement ||
            lastAdvance?.hrApprovedAt ||
            lastAdvance?.ceoApprovedAt ||
            lastAdvance?.createdAt;

          if (baseDate) {
            const waitUntil = new Date(baseDate);
            waitUntil.setMonth(waitUntil.getMonth() + minMonthsBetweenAdvances);
            if (reqDate < waitUntil) {
              return NextResponse.json(
                {
                  success: false,
                  message: `You must wait ${minMonthsBetweenAdvances} month${
                    minMonthsBetweenAdvances > 1 ? "s" : ""
                  } after your last advance before applying again.`,
                },
                { status: 400 }
              );
            }
          }
        }
      }

      // Check for existing pending advance requests in the current month
      const currentMonth = reqDate.getMonth();
      const currentYear = reqDate.getFullYear();
      const monthStart = new Date(currentYear, currentMonth, 1);
      const monthEnd = new Date(currentYear, currentMonth + 1, 0);

      const existingAdvanceThisMonth = await Request.findOne({
        employee: body.employee,
        category: "advance",
        status: "pending",
        "details.dateOfRequest": {
          $gte: monthStart,
          $lte: monthEnd,
        },
      }).lean();

      if (existingAdvanceThisMonth) {
        return NextResponse.json(
          {
            success: false,
            message: `You already have a pending advance request for this month. Please wait for it to be processed or cancel it before submitting a new one.`,
            existingRequest: {
              id: existingAdvanceThisMonth._id,
              status: existingAdvanceThisMonth.status,
              requestedAmount:
                existingAdvanceThisMonth.details?.requestedAmount,
              dateOfRequest: existingAdvanceThisMonth.details?.dateOfRequest
                ? new Date(
                    existingAdvanceThisMonth.details.dateOfRequest
                  ).toDateString()
                : "N/A",
            },
          },
          { status: 409 } // Conflict status code
        );
      }

      // Create Request with advance details embedded
      const { approvalsWithNeedApproval } = await buildApproversForRequest(
        body.category,
        body.employee
      );
      const request = await Request.create({
        employee: body.employee,
        category: body.category,
        status: body.status || requestStatus.PENDING,
        details: {
          department,
          designation,
          requestedAmount: body.requestedAmount,
          requestedType: body.requestedType || "amount",
          requestedPercent: body.requestedPercent || 0,
          reason: body.reason,
          dateOfRequest: reqDate,
          employeeAcknowledgmentUrl,
        },
        isReviewed: false,
        approvals: approvalsWithNeedApproval || [],
      });

      // Notify approvers about the new advance request
      try {
        const employeeDoc = await User.findById(body.employee)
          .select("firstName lastName company")
          .lean();
        const receivers = (approvalsWithNeedApproval || [])
          .map((a) => a.userId)
          .filter(Boolean);
        if (receivers.length) {
          const methods = [];
          if (body?.reminderSettings?.email) methods.push("email");
          if (
            body?.reminderSettings?.inApp ??
            body?.reminderSettings?.in_app ??
            true
          )
            methods.push("in_app");
          if (body?.reminderSettings?.whatsapp) methods.push("whatsapp");

          const fullName = `${employeeDoc?.firstName || ""} ${
            employeeDoc?.lastName || ""
          }`.trim();
          const title = "New Advance Request";
          const message = `${
            fullName || "An employee"
          } submitted an advance request (Amount: Rs. ${
            body.requestedAmount || 0
          }).`;

          await notificationService.saveByMethod({
            sender: body.employee,
            receivers,
            category: "requests",
            title,
            message,
            type: "info",
            link: `/requests/${request._id}`,
            companyId: employeeDoc?.company,
          });
        }
      } catch (e) {
        console.error("Advance notification error:", e);
      }

      return NextResponse.json(
        {
          success: true,
          message: "Advance salary request created successfully",
          request,
        },
        { status: 201 }
      );
    }

    if (body.category === "loan") {
      // Validate request window: 15th–25th of current month
      const reqDate = body.dateOfRequest
        ? new Date(body.dateOfRequest)
        : new Date();
      const day = reqDate.getDate();
      // if (false && (day < 15 || day > 25)) {
      //   return NextResponse.json(
      //     {
      //       success: false,
      //       message: "Loan requests are allowed only from 15th to 25th.",
      //     },
      //     { status: 400 }
      //   );
      // }

      // Load user to compute signature and organizational info
      const user = await User.findById(body.employee).select(
        "signature department designation company grossSalary"
      );
      const employeeAcknowledgmentUrl = user?.signature || "";
      const department = body.department || user?.department || null;
      const designation = body.designation || user?.designation || null;
      // Validate against Loan policy from HR settings
      let startDay = 15;
      let endDay = 25;
      let capType = "percent";
      let capValue = 30; // if percent: %, if fixed: Rs.
      let policyEnabled = true;
      let minMonthsBetweenLoan = 0;
      if (user?.company) {
        const settings = await HrSetting.findOne({
          company: user.company,
          isActive: true,
        }).lean();
        if (settings?.advancePolicy) {
          policyEnabled = settings.advancePolicy.enabled ?? true;
          startDay = Number(settings.advancePolicy.startDay ?? 15);
          endDay = Number(settings.advancePolicy.endDay ?? 25);
          capType =
            settings.advancePolicy.capType ??
            (settings.advancePolicy.maxAmount != null ? "fixed" : "percent");
          capValue = Number(
            settings.advancePolicy.capValue ??
              settings.advancePolicy.maxAmount ??
              0
          );
          minMonthsBetweenLoan = Number(
            settings.advancePolicy.minMonthsBetweenAdvances ?? 2
          );
        }
      }
      // if (policyEnabled) {
      //   const d = reqDate.getDate();
      //   if (d < startDay || d > endDay) {
      //     return NextResponse.json(
      //       {
      //         success: false,
      //         message:
      //           "Loan requests are allowed only from " +
      //           startDay +
      //           " to " +
      //           endDay +
      //           ".",
      //       },
      //       { status: 400 }
      //     );
      //   }
      //   let allowed = 0;
      //   if (capType === "percent") {
      //     const gross = Number(user?.grossSalary || 0);
      //     allowed = Math.floor((gross * capValue) / 100);
      //   } else if (capType === "fixed") {
      //     allowed = capValue;
      //   }
      //   if (allowed > 0 && Number(body.requestedAmount) > allowed) {
      //     return NextResponse.json(
      //       {
      //         success: false,
      //         message:
      //           "Requested amount exceeds max policy amount (Rs. " +
      //           allowed +
      //           ").",
      //       },
      //       { status: 400 }
      //     );
      //   }
      // }
      // Enforce waiting period between loans, if configured
      if (policyEnabled && minMonthsBetweenLoan > 0) {
        const lastLoan = await Request.findOne({
          employee: body.employee,
          category: "loan",
          status: "APPROVED",
        })
          .sort({
            // Prefer disbursement date when available
            dateOfDisbursement: -1,
            hrApprovedAt: -1,
            ceoApprovedAt: -1,
            createdAt: -1,
          })
          .lean();

        if (lastLoan) {
          const baseDate =
            lastLoan?.dateOfDisbursement ||
            lastLoan?.hrApprovedAt ||
            lastLoan?.ceoApprovedAt ||
            lastLoan?.createdAt;

          if (baseDate) {
            const waitUntil = new Date(baseDate);
            waitUntil.setMonth(waitUntil.getMonth() + minMonthsBetweenLoan);
            if (reqDate < waitUntil) {
              return NextResponse.json(
                {
                  success: false,
                  message: `You must wait ${minMonthsBetweenLoan} month${
                    minMonthsBetweenLoan > 1 ? "s" : ""
                  } after your last loan before applying again.`,
                },
                { status: 400 }
              );
            }
          }
        }
      }

      // Check for existing pending loan requests in the current month
      const currentMonth = reqDate.getMonth();
      const currentYear = reqDate.getFullYear();
      const monthStart = new Date(currentYear, currentMonth, 1);
      const monthEnd = new Date(currentYear, currentMonth + 1, 0);

      const existingLoanThisMonth = await Request.findOne({
        employee: body.employee,
        category: "loan",
        status: "pending",
        "details.dateOfRequest": {
          $gte: monthStart,
          $lte: monthEnd,
        },
      }).lean();

      if (existingLoanThisMonth) {
        return NextResponse.json(
          {
            success: false,
            message: `You already have a pending loan request for this month. Please wait for it to be processed or cancel it before submitting a new one.`,
            existingRequest: {
              id: existingLoanThisMonth._id,
              status: existingLoanThisMonth.status,
              requestedAmount: existingLoanThisMonth.details?.requestedAmount,
              dateOfRequest: existingLoanThisMonth.details?.dateOfRequest
                ? new Date(
                    existingLoanThisMonth.details.dateOfRequest
                  ).toDateString()
                : "N/A",
            },
          },
          { status: 409 } // Conflict status code
        );
      }

      // Create Request with loan details embedded
      const { approvalsWithNeedApproval } = await buildApproversForRequest(
        body.category,
        body.employee
      );
      const request = await Request.create({
        employee: body.employee,
        category: body.category,
        status: body.status || requestStatus.PENDING,
        details: {
          department,
          designation,
          requestedAmount: body.requestedAmount,
          requestedType: body.requestedType || "amount",
          requestedPercent: body.requestedPercent || 0,
          reason: body.reason,
          dateOfRequest: reqDate,
          employeeAcknowledgmentUrl,
          signature: body.details?.signature || "",
          confirmations: body.details?.confirmations || [],
          returnStartDate: body.details?.returnStartDate,
        },
        isReviewed: false,
        approvals: approvalsWithNeedApproval || [],
      });

      // Notify approvers about the new loan request
      try {
        const employeeDoc = await User.findById(body.employee)
          .select("firstName lastName company")
          .lean();
        const receivers = (approvalsWithNeedApproval || [])
          .map((a) => a.userId)
          .filter(Boolean);
        if (receivers.length) {
          const methods = [];
          if (body?.reminderSettings?.email) methods.push("email");
          if (
            body?.reminderSettings?.inApp ??
            body?.reminderSettings?.in_app ??
            true
          )
            methods.push("in_app");
          if (body?.reminderSettings?.whatsapp) methods.push("whatsapp");

          const fullName = `${employeeDoc?.firstName || ""} ${
            employeeDoc?.lastName || ""
          }`.trim();
          const title = "New Loan Request";
          const message = `${
            fullName || "An employee"
          } submitted a loan request (Amount: Rs. ${
            body.requestedAmount || 0
          }).`;

          await notificationService.saveByMethod({
            sender: body.employee,
            receivers,
            title,
            message,
            type: "info",
            link: `/requests/${request._id}`,
            category: "requests",
            companyId: employeeDoc?.company,
          });
        }
      } catch (e) {
        console.error("Loan notification error:", e);
      }

      return NextResponse.json(
        {
          success: true,
          message: "Loan request created successfully",
          request,
        },
        { status: 201 }
      );
    }

    return NextResponse.json(
      { success: false, message: "Invalid category" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Error creating request/resignation:", error);
    return NextResponse.json(
      {
        success: false,
        message: error.message,
      },
      { status: 400 }
    );
  }
}

export async function GET(req) {
  try {
    await dbConnect();

    // Get query parameters from URL
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page")) || 1;
    const limit = parseInt(searchParams.get("limit")) || 10;
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const employee = searchParams.get("employee") || "";
    const category = searchParams.get("category") || "";
    // Build query object
    let query = {};
    if (employee) {
      query.employee = mongoose.Types.ObjectId(employee);
    }
    // Add status filter if provided and not "ALL"
    if (status && status !== "ALL") {
      query.status = status;
    }

    // Calculate skip for pagination
    const skip = (page - 1) * limit;

    // Build aggregation pipeline for search functionality
    let pipeline = [
      // Populate employee
      {
        $lookup: {
          from: "users",
          localField: "employee",
          foreignField: "_id",
          as: "employee",
        },
      },
      { $unwind: { path: "$employee", preserveNullAndEmptyArrays: true } },

      // Populate approvals
      {
        $lookup: {
          from: "users",
          localField: "approvals.userId",
          foreignField: "_id",
          as: "approvalsDetails",
        },
      },
      {
        $addFields: {
          approvals: {
            $map: {
              input: "$approvals",
              as: "approval",
              in: {
                $mergeObjects: [
                  "$$approval",
                  {
                    userDetails: {
                      $arrayElemAt: [
                        {
                          $filter: {
                            input: "$approvalsDetails",
                            cond: { $eq: ["$$this._id", "$$approval.userId"] },
                          },
                        },
                        0,
                      ],
                    },
                  },
                ],
              },
            },
          },
        },
      },

      // Remove intermediate fields
      {
        $project: {
          approvalsDetails: 0,
        },
      },
    ];

    // Filter by category if provided
    if (category) {
      pipeline.push({ $match: { category } });
    }

    // Add search conditions if search term provided
    if (search) {
      pipeline.push({
        $match: {
          $or: [
            { "employee.firstName": { $regex: search, $options: "i" } },
            { "employee.lastName": { $regex: search, $options: "i" } },
            { "employee.employeeId": { $regex: search, $options: "i" } },
            { category: { $regex: search, $options: "i" } },
            { status: { $regex: search, $options: "i" } },
          ],
        },
      });
    }

    // Add status filter to pipeline if provided
    if (status && status !== "ALL") {
      pipeline.push({
        $match: { status: status },
      });
    }

    // Add sorting
    pipeline.push({
      $sort: { createdAt: -1 },
    });

    // Get total count for pagination
    const countPipeline = [...pipeline, { $count: "total" }];
    const totalResult = await Request.aggregate(countPipeline);
    const totalRecords = totalResult.length > 0 ? totalResult[0].total : 0;
    const totalPages = Math.ceil(totalRecords / limit);

    // Add pagination to main pipeline
    pipeline.push({ $skip: skip }, { $limit: limit });

    // Execute the aggregation
    const requests = await Request.aggregate(pipeline);

    return NextResponse.json({
      success: true,
      result: requests,
      currentPage: page,
      totalPages,
      totalRecords,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    });
  } catch (err) {
    console.error("Error fetching requests:", err);
    return NextResponse.json(
      { success: false, message: "Failed to fetch requests" },
      { status: 500 }
    );
  }
}
