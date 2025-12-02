// src/lib/emailVariablePopulator.js
import User from "@/models/User";
import Company from "@/models/Company";
import Employee from "@/models/User";

/**
 * Auto-populate email template variables from database
 * @param {string} userId - Current user ID
 * @param {string} templateCategory - Template category (welcome, hr, notification, etc.)
 * @param {Object} customData - Additional data to merge
 * @returns {Object} - Populated variables
 */
export async function populateEmailVariables(
  userId,
  templateCategory = "general",
  customData = {}
) {
  try {
    // Fetch current user with company details
    const currentUser = await User.findById(userId).populate("company");
    if (!currentUser) {
      throw new Error("User not found");
    }

    // Base variables available for all templates
    const baseVariables = {
      // User Information
      user_name: currentUser.name,
      user_email: currentUser.email,
      user_id: currentUser._id.toString(),

      // Company Information
      company_name: currentUser.company?.name || "Your Company",
      company_email: currentUser.company?.email || "info@company.com",
      support_email: currentUser.company?.supportEmail || "support@company.com",

      // System URLs
      dashboard_url: `${process.env.NEXTAUTH_URL}/dashboard`,
      login_url: `${process.env.NEXTAUTH_URL}/login`,
      help_url: `${process.env.NEXTAUTH_URL}/help`,

      // Date/Time
      current_year: new Date().getFullYear().toString(),
      current_date: new Date().toLocaleDateString(),
      current_datetime: new Date().toLocaleString(),

      // Default values for common template variables
      activation_date: new Date().toLocaleDateString(),
      birthday_date: new Date().toLocaleDateString(),
      change_datetime: new Date().toLocaleString(),
    };

    // Category-specific variables
    let categoryVariables = {};

    switch (templateCategory) {
      case "welcome":
      case "onboarding":
        categoryVariables = {
          welcome_message: `Welcome to ${
            currentUser.company?.name || "our platform"
          }!`,
          onboarding_url: `${process.env.NEXTAUTH_URL}/onboarding`,
          team_size: await User.countDocuments({
            company: currentUser.company?._id,
          }),
        };
        break;

      case "hr":
        // Try to get employee details if available
        const employee = await Employee.findOne({
          email: currentUser.email,
        }).populate("department");
        if (employee) {
          categoryVariables = {
            employee_name: employee.name || currentUser.name,
            employee_id: employee.employeeId || "N/A",
            department: employee.department?.name || "General",
            position: employee.position || "Employee",
            years_with_company: employee.joiningDate
              ? Math.floor(
                  (new Date() - new Date(employee.joiningDate)) /
                    (365.25 * 24 * 60 * 60 * 1000)
                )
              : 0,
            birthday_surprise: "Special birthday gift from HR",
            team_message: "Happy birthday from all of us!",
            celebration_time: "3:00 PM in the main conference room",
          };
        } else {
          categoryVariables = {
            employee_name: currentUser.name,
            department: "General",
            position: "Employee",
            years_with_company: 1,
            birthday_surprise: "Special birthday gift",
            team_message: "Happy birthday!",
            celebration_time: "3:00 PM",
          };
        }
        break;

      case "system":
      case "notification":
        categoryVariables = {
          security_email:
            currentUser.company?.securityEmail ||
            currentUser.company?.supportEmail ||
            "security@company.com",
          security_url: `${process.env.NEXTAUTH_URL}/security`,
          contact_url: `${process.env.NEXTAUTH_URL}/contact`,
          reset_url: `${process.env.NEXTAUTH_URL}/reset-password?token=sample-token`,
          verification_url: `${process.env.NEXTAUTH_URL}/verify?token=sample-token`,
          expiry_time: "30",
          reference_id: `REF-${Date.now()}`,
          suspension_reason: "Policy violation",
          suspension_date: new Date().toLocaleDateString(),
          account_type: currentUser.role || "Standard",
        };
        break;

      case "leave":
        categoryVariables = {
          leave_type: "Annual Leave",
          leave_dates: "January 15-20, 2024",
          leave_duration: "5 days",
          approval_status: "Pending",
        };
        break;

      case "attendance":
        categoryVariables = {
          attendance_date: new Date().toLocaleDateString(),
          check_in_time: "9:00 AM",
          check_out_time: "5:00 PM",
          total_hours: "8 hours",
        };
        break;

      default:
        // General category - no additional variables
        break;
    }

    // Merge all variables (customData overrides everything)
    return {
      ...baseVariables,
      ...categoryVariables,
      ...customData,
    };
  } catch (error) {
    console.error("Error populating email variables:", error);
    // Return minimal variables on error
    return {
      user_name: "User",
      user_email: "user@company.com",
      company_name: "Company",
      current_year: new Date().getFullYear().toString(),
      current_date: new Date().toLocaleDateString(),
      ...customData,
    };
  }
}

/**
 * Get available variables for a specific template category
 * @param {string} category - Template category
 * @returns {Array} - Array of variable objects with name and description
 */
export function getAvailableVariables(category = "general") {
  const baseVariables = [
    {
      name: "user_name",
      description: "Current user's full name",
      required: true,
    },
    {
      name: "user_email",
      description: "Current user's email address",
      required: true,
    },
    { name: "company_name", description: "Company name", required: true },
    {
      name: "support_email",
      description: "Support contact email",
      required: false,
    },
    {
      name: "dashboard_url",
      description: "Link to user dashboard",
      required: false,
    },
    { name: "current_year", description: "Current year", required: false },
    { name: "current_date", description: "Current date", required: false },
  ];

  const categoryVariables = {
    welcome: [
      {
        name: "welcome_message",
        description: "Personalized welcome message",
        required: false,
      },
      {
        name: "onboarding_url",
        description: "Link to onboarding process",
        required: false,
      },
      {
        name: "team_size",
        description: "Number of team members",
        required: false,
      },
    ],
    hr: [
      {
        name: "employee_name",
        description: "Employee's full name",
        required: true,
      },
      {
        name: "department",
        description: "Employee's department",
        required: false,
      },
      {
        name: "position",
        description: "Employee's position/title",
        required: false,
      },
      {
        name: "years_with_company",
        description: "Years employed",
        required: false,
      },
      {
        name: "birthday_surprise",
        description: "Birthday surprise details",
        required: false,
      },
    ],
    system: [
      {
        name: "reset_url",
        description: "Password reset link",
        required: false,
      },
      {
        name: "verification_url",
        description: "Email verification link",
        required: false,
      },
      { name: "expiry_time", description: "Link expiry time", required: false },
      {
        name: "security_email",
        description: "Security team contact",
        required: false,
      },
    ],
  };

  return [...baseVariables, ...(categoryVariables[category] || [])];
}
