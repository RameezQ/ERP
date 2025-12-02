import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import FeedbackResponse from "@/models/FeedbackResponse";
import { buildCompanyFilter } from "@/lib/apiHelpers";
import moment from "moment";


export async function GET(request) {
  try {
    await dbConnect();

    const companyFilter = buildCompanyFilter(request, "company");

    // Get today date range
    const todayStart = moment().startOf("day").toDate();
    const todayEnd = moment().endOf("day").toDate();
    const baseQuery = { removed: false };
    if (companyFilter && Object.keys(companyFilter).length > 0) {
      Object.assign(baseQuery, companyFilter);
    }
    const totalFeedbacks = await FeedbackResponse.countDocuments(baseQuery);
    console.log(totalFeedbacks,"All reports");
    // Total today submitted reports
    const todaySubmittedQuery = {
      ...baseQuery,
      status: "submitted",
      submittedAt: {
        $gte: todayStart,
        $lte: todayEnd,
      },
    };
    const totalTodaySubmitted = await FeedbackResponse.countDocuments(
        todaySubmittedQuery
    );
    console.log(totalTodaySubmitted, "today submitted query");

    // Total today approved reports 
    const todayApprovedQuery = {
      ...baseQuery,
      status: "approved",
      reviewedAt: {
        $gte: todayStart,
        $lte: todayEnd,
      },
    };
    const totalTodayApproved = await FeedbackResponse.countDocuments(
      todayApprovedQuery
    );
    // Total today pending reports (draft status, created today)
    const todayPendingQuery = {
      ...baseQuery,
      status: "draft",
      createdAt: {
        $gte: todayStart,
        $lte: todayEnd,
      },
    };
    const totalTodayPending = await FeedbackResponse.countDocuments(
      todayPendingQuery
    );

    return NextResponse.json({
      success: true,
      result: {
        totalFeedbacks,
        totalTodaySubmitted,
        totalTodayApproved,
        totalTodayPending,
      },
    });
  } catch (error) {
    console.error("GET /api/report-responses/stats error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}


