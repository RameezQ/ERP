import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import GeneralSetting from "@/models/GeneralSetting";
import { getServerSession } from "@/lib/auth";

// GET: Fetch general settings for the current company
export async function GET(req) {
  await dbConnect();
  //   const user = await getServerSession();

  //   if (!user?.company) {
  //     return NextResponse.json(
  //       { success: false, message: "No company found" },
  //       { status: 401 }
  //     );
  //   }
  const setting = await GeneralSetting.findOne({});
  return NextResponse.json({ success: true, setting });
}

// POST: Create or update general settings for the current company
export async function POST(req) {
  await dbConnect();
  const body = await req.json();
  const update = {
    ...body,
    currency: body.currency,
    taxYearStart: body.taxYearStart,
    taxYearEnd: body.taxYearEnd,
    payrollCycle: body.payrollCycle,
    payrollMonthStart: body.payrollMonthStart,
    payrollMonthEnd: body.payrollMonthEnd,
    providentFundPercentage: body.providentFundPercentage,
    // Add more fields as needed
  };
  const setting = await GeneralSetting.findOneAndUpdate(
    {},
    { $set: update },
    { upsert: true, new: true }
  );
  return NextResponse.json({ success: true, setting });
}
