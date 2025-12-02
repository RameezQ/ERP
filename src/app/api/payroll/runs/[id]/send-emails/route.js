import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Payrun from "@/models/Payrun";
import Payslip from "@/models/Payslip";
import { emailServiceManager } from "@/services/emailService";
import { notificationService } from "@/services/notificationService";
import { getServerSession } from "@/lib/auth";

export async function POST(request, { params }) {
  try {
    await dbConnect();
    const { id } = await params;

    // Get session for sender info
    const session = await getServerSession();
    const sender = session?.user?.id || session?.user?._id;
    const sessionCompanyId = session?.user?.company;

    // Fetch the payrun
    const payrun = await Payrun.findById(id).populate("company", "companyName");

    if (!payrun) {
      return NextResponse.json(
        { success: false, message: "Payrun not found" },
        { status: 404 }
      );
    }

    if (payrun.status !== "APPROVED") {
      return NextResponse.json(
        {
          success: false,
          message: "Only approved payrolls can be sent via email",
        },
        { status: 400 }
      );
    }

    // Fetch payslips for this payrun
    const payslips = await Payslip.find({ payrun: id })
      .populate({
        path: "employeeRef",
        select: "firstName lastName email employeeId _id company",
        populate: {
          path: "company",
          select: "companyName",
        },
      })
      .lean();

    console.log(`Found ${payslips.length} payslips for payrun ${id}`);

    const companyId = payrun.company?._id || payrun.company || sessionCompanyId;
    console.log("Company ID:", companyId);

    let emailService;
    try {
      emailService = await emailServiceManager.getEmailService(companyId);
      console.log("Email service found:", emailService._id);
    } catch (e) {
      console.error("Email service error:", e);
      return NextResponse.json(
        {
          success: false,
          message: "No email service configured for this company",
        },
        { status: 400 }
      );
    }

    const results = {
      sent: 0,
      failed: 0,
      errors: [],
    };

    // Collect all employee IDs for batch notification
    const notificationReceivers = [];

    console.log("Starting to send emails to employees...");

    // Prepare month and year for emails
    const monthName = payrun.month
      ? new Date(payrun.year, payrun.month - 1, 1).toLocaleString(undefined, {
          month: "long",
        })
      : new Date(payrun.periodStart).toLocaleString(undefined, {
          month: "long",
        });
    const year = payrun.year || new Date(payrun.periodStart).getFullYear();

    // Send emails concurrently in batches for better performance
    const BATCH_SIZE = 10; // Process 10 emails at a time
    const emailPromises = (payslips || []).map(async (slip) => {
      const employeeUser = slip.employeeRef;
      const employeeSnapshot = slip.employee;

      // Check if employee user exists and has email
      if (!employeeUser?.email) {
        return {
          success: false,
          employeeId: employeeSnapshot?.employeeId || "Unknown",
          reason: "No email address",
        };
      }

      try {
        const emailContent = generatePayslipEmailHTML(
          employeeSnapshot,
          slip,
          monthName,
          year,
          payrun.company?.companyName ||
            employeeUser.company?.companyName ||
            "Your Company"
        );

        // Send email using the email service
        await emailServiceManager.sendEmail({
          companyId: companyId,
          serviceId: emailService._id,
          to: employeeUser.email,
          subject: `Payslip for ${monthName} ${year}`,
          html: emailContent,
        });

        return {
          success: true,
          employeeId: employeeSnapshot?.employeeId,
          userId: employeeUser._id,
          email: employeeUser.email,
        };
      } catch (error) {
        console.error(
          `Failed to send email to ${employeeUser?.email}:`,
          error.message
        );
        return {
          success: false,
          employeeId: employeeSnapshot?.employeeId,
          email: employeeUser?.email,
          reason: error.message,
        };
      }
    });

    // Process emails in batches
    for (let i = 0; i < emailPromises.length; i += BATCH_SIZE) {
      const batch = emailPromises.slice(i, i + BATCH_SIZE);
      const batchResults = await Promise.allSettled(batch);

      batchResults.forEach((result) => {
        if (result.status === "fulfilled") {
          const emailResult = result.value;
          if (emailResult.success) {
            results.sent++;
            if (emailResult.userId) {
              notificationReceivers.push(emailResult.userId);
            }
            console.log(
              `✓ Sent to ${emailResult.email} (${emailResult.employeeId})`
            );
          } else {
            results.failed++;
            results.errors.push({
              employeeId: emailResult.employeeId,
              email: emailResult.email,
              reason: emailResult.reason,
            });
            console.log(
              `✗ Skipped ${emailResult.employeeId}: ${emailResult.reason}`
            );
          }
        } else {
          results.failed++;
          console.error("Email promise rejected:", result.reason);
        }
      });

      console.log(
        `Batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(
          emailPromises.length / BATCH_SIZE
        )} complete`
      );
    }

    console.log(
      `Email sending complete. Sent: ${results.sent}, Failed: ${results.failed}`
    );

    // Send in-app notifications to all employees who received emails
    if (notificationReceivers.length > 0 && sender) {
      try {
        const monthName = payrun.month
          ? new Date(payrun.year, payrun.month - 1, 1).toLocaleString(
              undefined,
              { month: "long" }
            )
          : new Date(payrun.periodStart).toLocaleString(undefined, {
              month: "long",
            });
        const year = payrun.year || new Date(payrun.periodStart).getFullYear();

        await notificationService.saveByMethod({
          sender,
          receivers: notificationReceivers,
          title: "Payslip Available",
          type: "info",
          link: `/hr/payroll/${id}`,
          deliver: false, // Email already sent above
          message: `Your payslip for ${monthName} ${year} has been sent to your email. Net salary: ${
            payrun.totals?.net?.toLocaleString() || 0
          }`,
          category: "salary",
          companyId: companyId,
        });
      } catch (notifError) {
        console.error("Failed to send notifications:", notifError);
        // Don't fail the entire request if notifications fail
      }
    }

    return NextResponse.json({
      success: true,
      sent: results.sent,
      failed: results.failed,
      errors: results.errors,
      message: `Emails sent to ${results.sent} employees. ${
        results.failed > 0 ? `${results.failed} failed.` : ""
      }`,
    });
  } catch (error) {
    console.error("Error sending payslip emails:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to send emails",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

// Helper function to generate payslip email HTML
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
