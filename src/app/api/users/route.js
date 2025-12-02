import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import User from "@/models/User";
import Department from "@/models/Department";
import Designation from "@/models/Designation";
import Company from "@/models/Company";
import EmailService from "@/models/EmailService";
import { emailServiceManager } from "@/services/emailService";

const welcomeEmailTemplate = `
<!DOCTYPE html>
<html>
  <body style="margin:0; padding:0; background-color:#f4f4f4; font-family:Arial, sans-serif; color:#333;">
    <p align="center" style="padding-top:20px;">
      <img src="{{logoUrl}}" alt="Company Logo" width="120" style="max-width:120px; height:auto; object-fit:contain;" />
    </p>
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f4; padding:20px;">
      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0" style="background:#fff; border-radius:8px; overflow:hidden;">
            <tr>
              <td align="center" style="background:#2563eb; padding:30px 20px;">
                <h1 style="margin:0; font-size:24px; color:#fff;">Welcome to <strong>{{company_name}}</strong></h1>
              </td>
            </tr>
            <tr>
              <td style="padding:30px 40px;">
                <p style="font-size:16px; margin:0 0 15px;">
                  Hi <strong>{{name}}</strong>,
                </p>
                <p style="font-size:15px; line-height:1.6; margin:0 0 15px 0;">
                  We're excited to have you on board! Your account has been created successfully.  
                  You can now log in to your dashboard and start exploring.
                </p>
                
                {{#if showCredentials}}
                <p style="font-size:15px; line-height:1.6; margin:0 0 20px;">
                  Below are your login credentials:
                </p>

                <!-- Credentials Box -->
                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:16px; margin:20px 0; font-family:monospace;">
                  <p style="margin:8px 0; font-size:14px;">
                    <strong>Email:</strong> {{email}}
                  </p>
                  <p style="margin:8px 0; font-size:14px;">
                    <strong>Password:</strong> {{password}}
                  </p>
                </div>

                <p style="font-size:14px; color:#64748b; margin:15px 0;">
                  🔐 <em>Please change your password after first login.</em>
                </p>
                {{/if}}

                <div style="text-align:center; margin:25px 0;">
                  <a href="http://gms.margroup.com.pk" 
                     style="background:#2563eb; color:#fff; text-decoration:none; padding:12px 24px; border-radius:6px; font-size:16px; display:inline-block;">
                    Go to Dashboard
                  </a>
                </div>
                <p style="font-size:13px; color:#666; line-height:1.5; margin:0;">
                  Thank you for joining us!<br/>
                  – The Dashboard Team
                </p>
              </td>
            </tr>
            <tr>
              <td align="center" style="background:#f9fafb; padding:20px; font-size:12px; color:#999;">
                © {{year}} Dashboard Inc. All rights reserved.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;

export async function GET(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);

    // Pagination
    const pageSizeParam = searchParams.get("pageSize");
    const isAll = pageSizeParam === "all";

    const page = parseInt(searchParams.get("page")) || 1;
    const limit = parseInt(pageSizeParam) || 20;
    const skip = (page - 1) * limit;

    // Filters
    const search = searchParams.get("search") || "";
    const department = searchParams.get("department");
    const status = searchParams.get("status");
    const company = searchParams.get("company");
    const designation = searchParams.get("designation");
    const isUser = searchParams.get("isUser") === "true"; // convert string → boolean
    const includeReportsTo = searchParams.get("includeReportsTo") === "true";

    // Base query
    let query = { isEmployeeToUser: true };

    // Apply filters only if meaningful
    if (status && status !== "all") query.status = status;
    if (department && department !== "all") query.department = department;
    if (company && company !== "all") query.company = company;
    if (designation && designation !== "all") query.designation = designation;
    if (isUser) query.isEmployeeToUser = true;

    // Search filter
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: "i" } },
        { lastName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { employeeId: { $regex: search, $options: "i" } },
      ];
    }

    // Fetch data
    let usersQuery = User.find(query)
      .populate("department", "title")
      .populate("designation", "title")
      .sort({ createdAt: -1 });

    // Apply pagination only if not fetching all
    if (!isAll) {
      usersQuery = usersQuery.skip(skip).limit(limit);
    }

    if (includeReportsTo) {
      usersQuery = usersQuery.populate({
        path: "reportsTo",
        select: "name firstName lastName email employeeId",
      });
    }

    const users = await usersQuery;

    // Total count for pagination
    const total = await User.countDocuments(query);

    return NextResponse.json(
      {
        data: users,
        total: isAll ? 1 : Math.ceil(total / limit),
        page: isAll ? 1 : page,
        limit: isAll ? total : limit,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("❌ Error fetching users:", error);
    return NextResponse.json(
      { error: "Failed to fetch users" },
      { status: 500 }
    );
  }
}
export async function POST(req) {
  try {
    await dbConnect();
    const body = await req.json();
    const { email, password, role, companyId, ...userData } = body;

    // Check if email is provided
    if (!email || !role) {
      return NextResponse.json(
        { error: "Email and role are required." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.toLowerCase().trim())) {
      return NextResponse.json(
        { error: "Invalid email format." },
        { status: 400 }
      );
    }

    // ⭐ Only validate password if it's provided
    if (password && password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long." },
        { status: 400 }
      );
    }

    let currentCompany = companyId;

    // If no company passed, try to get from existing user
    const existingUser = await User.findOne({
      email: email.toLowerCase().trim(),
      isActive: true,
    }).select("_id company isEmployeeToUser");

    if (!existingUser) {
      return NextResponse.json(
        { error: "Employee not exist" },
        { status: 400 }
      );
    }
    if (existingUser.isEmployeeToUser) {
      return NextResponse.json(
        { error: "User with this email already exists in this company." },
        { status: 409 }
      );
    }
    if (!currentCompany) {
      currentCompany = existingUser.company;
    }
    if (!currentCompany) {
      return NextResponse.json(
        { error: "Company is required." },
        { status: 400 }
      );
    }

    const companyExists = await Company.findById(currentCompany);
    if (!companyExists) {
      return NextResponse.json(
        { error: "Invalid company reference." },
        { status: 400 }
      );
    }

    // Create or update user
    const userToUpdate = await User.findById(existingUser?._id);

    // Update user fields
    userToUpdate.email = email.toLowerCase().trim();

    // ⭐ Only update password if provided
    if (password) {
      userToUpdate.password = password; // This will be hashed by the pre-save middleware
    }

    userToUpdate.role = role;
    userToUpdate.isEmployeeToUser = true;
    userToUpdate.company = currentCompany;
    userToUpdate.previousEmployment = userData.previousEmployment || {};
    // Apply other user data
    Object.assign(userToUpdate, userData);

    // Save the user (this will trigger password hashing)
    const newUser = await userToUpdate.save();

    // Find email service
    const emailService = await EmailService.findOne({
      company: currentCompany,
      "status.isActive": true,
      "status.isDefault": true,
    });

    if (emailService) {
      const logoUrl =
        companyExists.logo?.[0]?.url || "https://placehold.co/120x50";
      const companyName = companyExists.companyName || "Our Company";

      let html = welcomeEmailTemplate
        .replace(/{{name}}/g, newUser.firstName || "User")
        .replace(/{{logoUrl}}/g, logoUrl)
        .replace(/{{company_name}}/g, companyName)
        .replace(/{{email}}/g, newUser.email)
        .replace(/{{year}}/g, new Date().getFullYear());

      // ✅ Handle password visibility
      if (password) {
        // Show password normally
        html = html
          .replace("{{#if showCredentials}}", "")
          .replace("{{/if}}", "")
          .replace(/{{password}}/g, password);
      } else {
        // Just remove password line — keep email visible
        html = html
          .replace(
            /<p style="margin:8px 0; font-size:14px;">\s*<strong>Password:<\/strong>.*?<\/p>/,
            ""
          )
          .replace("{{#if showCredentials}}", "")
          .replace("{{/if}}", "")
          .replace(/{{password}}/g, "");
      }

      await emailServiceManager.sendEmail({
        companyId: currentCompany,
        serviceId: emailService._id,
        to: newUser.email,
        subject: "Welcome Dashboard",
        html,
      });
    }

    return NextResponse.json(
      {
        message: "User created successfully",
        user: {
          _id: newUser._id,
          email: newUser.email,
          role: newUser.role,
          company: newUser.company,
          createdAt: newUser.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("❌ Error creating user:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("id");

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }
    console.log(userId, "User ID");
    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    console.log(user, "User Data");
    // Instead of deleting, just set isEmployeeToUser to false
    user.isEmployeeToUser = false;
    await user.save();

    return NextResponse.json(
      { message: "User access revoked successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("❌ Error revoking user access:", error);
    return NextResponse.json(
      { error: "Failed to revoke user access" },
      { status: 500 }
    );
  }
}
