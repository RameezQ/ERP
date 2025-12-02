import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Payrun from "@/models/Payrun";
import Payslip from "@/models/Payslip";
import { emailServiceManager } from "@/services/emailService";
import { getServerSession } from "@/lib/auth";

export async function POST(request) {
  try {
    await dbConnect();

    // Get session for company info
    const session = await getServerSession();
    const companyId = session?.user?.company;

    if (!companyId) {
      return NextResponse.json(
        { success: false, message: "No company found in session" },
        { status: 400 }
      );
    }

    // Get email service
    let emailService;
    try {
      emailService = await emailServiceManager.getEmailService(companyId);
    } catch (e) {
      return NextResponse.json(
        {
          success: false,
          message: "No email service configured for this company",
          error: e.message,
        },
        { status: 400 }
      );
    }

    // Find first approved payrun with payslips
    const payrun = await Payrun.findOne({
      //   company: companyId,
      status: "APPROVED",
    })
      .populate("company", "companyName")
      .sort({ createdAt: -1 });

    if (!payrun) {
      return NextResponse.json(
        {
          success: false,
          message: "No approved payrun found to test with",
        },
        { status: 404 }
      );
    }

    // Get first payslip with employee email
    const payslip = await Payslip.findOne({ payrun: payrun._id })
      .populate({
        path: "employeeRef",
        select: "firstName lastName email employeeId _id company",
        populate: {
          path: "company",
          select: "companyName",
        },
      })
      .lean();

    if (!payslip || !payslip.employeeRef?.email) {
      return NextResponse.json(
        {
          success: false,
          message: "No payslip found with employee email for testing",
        },
        { status: 404 }
      );
    }

    const employeeUser = payslip.employeeRef;
    const employeeSnapshot = payslip.employee;

    // Prepare month and year
    const monthName = payrun.month
      ? new Date(payrun.year, payrun.month - 1, 1).toLocaleString(undefined, {
          month: "long",
        })
      : new Date(payrun.periodStart).toLocaleString(undefined, {
          month: "long",
        });
    const year = payrun.year || new Date(payrun.periodStart).getFullYear();

    // Generate payslip email HTML
    const emailContent = generatePayslipEmailHTML(
      employeeSnapshot,
      payslip,
      monthName,
      year,
      payrun.company?.companyName ||
        employeeUser.company?.companyName ||
        "Your Company"
    );

    // Send test email
    console.log("Attempting to send test payslip email");
    console.log("To:", employeeUser.email);
    console.log("Employee:", employeeSnapshot?.employeeId);
    console.log("Company ID:", companyId);
    console.log("Email Service ID:", emailService._id);

    const result = await emailServiceManager.sendEmail({
      companyId: companyId,
      serviceId: emailService._id,
      to: "rq.codecrafter@gmail.com",
      subject: `[TEST] Payslip for ${monthName} ${year}`,
      html: emailContent,
    });

    console.log("Test email sent successfully:", result);

    return NextResponse.json({
      success: true,
      message: "Test payslip email sent successfully",
      sentTo: "rq.codecrafter@gmail.com",
      employee: {
        id: employeeSnapshot?.employeeId,
        name: `${employeeSnapshot?.firstName} ${employeeSnapshot?.lastName}`,
      },
      payrun: {
        month: monthName,
        year: year,
      },
    });
  } catch (error) {
    console.error("Error sending test email:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to send test email",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

// Helper function to generate payslip email HTML (same as send-emails route)
function generatePayslipEmailHTML(
  employee,
  slip,
  monthName,
  year,
  companyName
) {
  const baseSalary = Number(slip.baseSalary || 0);
  const allowancesTotal = (slip.allowances || []).reduce(
    (sum, a) => sum + Number(a.amount || 0),
    0
  );
  const deductionsTotal = (slip.deductions || []).reduce(
    (sum, d) => sum + Number(d.amount || 0),
    0
  );
  const gross = baseSalary + allowancesTotal;
  const net = slip.net || 0;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Payslip - ${monthName} ${year}</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
  <div style="max-width: 600px; margin: 20px auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
    
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
      <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: bold;">${companyName}</h1>
      <p style="margin: 10px 0 0 0; color: #ffffff; font-size: 16px; opacity: 0.9;">Payslip for ${monthName} ${year}</p>
    </div>

    <!-- Employee Info -->
    <div style="padding: 30px; background-color: #f8f9fa;">
      <h2 style="margin: 0 0 20px 0; color: #333333; font-size: 20px;">Employee Details</h2>
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 8px 0; color: #666666; font-size: 14px;">Name:</td>
          <td style="padding: 8px 0; color: #333333; font-size: 14px; font-weight: 600; text-align: right;">${
            employee.firstName
          } ${employee.lastName}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #666666; font-size: 14px;">Employee ID:</td>
          <td style="padding: 8px 0; color: #333333; font-size: 14px; font-weight: 600; text-align: right;">${
            employee.employeeId
          }</td>
        </tr>
      </table>
    </div>

    <!-- Salary Breakdown -->
    <div style="padding: 30px;">
      <h2 style="margin: 0 0 20px 0; color: #333333; font-size: 20px;">Salary Breakdown</h2>
      
      <!-- Earnings -->
      <div style="margin-bottom: 20px;">
        <h3 style="margin: 0 0 12px 0; color: #667eea; font-size: 16px; border-bottom: 2px solid #667eea; padding-bottom: 8px;">Earnings</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; color: #666666; font-size: 14px;">Base Salary</td>
            <td style="padding: 8px 0; color: #333333; font-size: 14px; font-weight: 600; text-align: right;">${baseSalary.toLocaleString()}</td>
          </tr>
          ${
            (slip.allowances || [])
              .map(
                (a) => `
          <tr>
            <td style="padding: 8px 0; color: #666666; font-size: 14px;">${
              a.name
            }</td>
            <td style="padding: 8px 0; color: #333333; font-size: 14px; font-weight: 600; text-align: right;">${Number(
              a.amount || 0
            ).toLocaleString()}</td>
          </tr>
          `
              )
              .join("") || ""
          }
          <tr style="border-top: 1px solid #e0e0e0;">
            <td style="padding: 12px 0 8px 0; color: #333333; font-size: 14px; font-weight: bold;">Gross Salary</td>
            <td style="padding: 12px 0 8px 0; color: #667eea; font-size: 16px; font-weight: bold; text-align: right;">${gross.toLocaleString()}</td>
          </tr>
        </table>
      </div>

      <!-- Deductions -->
      ${
        (slip.deductions || []).length > 0
          ? `
      <div style="margin-bottom: 20px;">
        <h3 style="margin: 0 0 12px 0; color: #dc3545; font-size: 16px; border-bottom: 2px solid #dc3545; padding-bottom: 8px;">Deductions</h3>
        <table style="width: 100%; border-collapse: collapse;">
          ${(slip.deductions || [])
            .map(
              (d) => `
          <tr>
            <td style="padding: 8px 0; color: #666666; font-size: 14px;">${
              d.name
            }${d.days ? ` (${d.days} days)` : ""}</td>
            <td style="padding: 8px 0; color: #333333; font-size: 14px; font-weight: 600; text-align: right;">${Number(
              d.amount || 0
            ).toLocaleString()}</td>
          </tr>
          `
            )
            .join("")}
          <tr style="border-top: 1px solid #e0e0e0;">
            <td style="padding: 12px 0 8px 0; color: #333333; font-size: 14px; font-weight: bold;">Total Deductions</td>
            <td style="padding: 12px 0 8px 0; color: #dc3545; font-size: 16px; font-weight: bold; text-align: right;">${deductionsTotal.toLocaleString()}</td>
          </tr>
        </table>
      </div>
      `
          : ""
      }

      <!-- Net Salary -->
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; border-radius: 8px; margin-top: 20px;">
        <table style="width: 100%;">
          <tr>
            <td style="color: #ffffff; font-size: 18px; font-weight: bold;">Net Salary</td>
            <td style="color: #ffffff; font-size: 24px; font-weight: bold; text-align: right;">${net.toLocaleString()}</td>
          </tr>
        </table>
      </div>
    </div>

    <!-- Footer -->
    <div style="padding: 20px 30px; background-color: #f8f9fa; text-align: center; border-top: 1px solid #e0e0e0;">
      <p style="margin: 0; color: #666666; font-size: 12px;">This is a system-generated email. Please do not reply to this message.</p>
      <p style="margin: 8px 0 0 0; color: #999999; font-size: 11px;">© ${year} ${companyName}. All rights reserved.</p>
    </div>

  </div>
</body>
</html>
  `;
}
