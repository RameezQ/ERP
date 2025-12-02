import { auth } from "../../auth";

export async function getServerSession() {
  try {
    // Get the session
    const session = await auth();

    // Basic session validation checks
    if (!session) {
      console.error("No session found");
      throw new Error("Unauthorized - No session found");
    }

    if (!session.user) {
      console.error("No user in session");
      throw new Error("Unauthorized - No user in session");
    }

    // Check required user fields
    const requiredFields = ["id", "email", "name", "role"];
    for (const field of requiredFields) {
      if (!session.user[field]) {
        console.error(`Missing required field in session: ${field}`);
        throw new Error(`Unauthorized - Missing user ${field}`);
      }
    }

    // Check session validity flag (added in root auth.js)
    if (session.user.sessionValid === false) {
      console.error("Session marked as invalid");
      throw new Error("Unauthorized - Invalid session");
    }

    // Check if session is expired by comparing creation time
    if (session.user.sessionCreatedAt) {
      const sessionAge = (Date.now() - session.user.sessionCreatedAt) / 1000; // in seconds
      const maxSessionAge = 24 * 60 * 60; // 24 hours in seconds

      if (sessionAge > maxSessionAge) {
        console.error("Session expired by time");
        throw new Error("Unauthorized - Session expired");
      }
    } else {
      console.error("Session has no creation timestamp");
      throw new Error("Unauthorized - Invalid session timestamp");
    }

    // Ensure we have necessary user data
    const userData = {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name || session.user.firstName || "",
      role: session.user.role,
      company: session.user.companyId || session.user.company,
      sessionCreatedAt: session.user.sessionCreatedAt,
      sessionValid: session.user.sessionValid !== false, // Default to true if not explicitly false
    };

    return {
      ...session,
      user: userData,
    };
  } catch (error) {
    console.error("Session validation error:", error);
    throw new Error("Authentication failed");
  }
}

// Helper function to check if user has required permissions
export function checkPermissions(session, requiredPermissions) {
  if (!session?.user?.role) {
    return false;
  }

  // Add your permission checking logic here
  // This is just an example - modify according to your needs
  const userRole = session.user.role;

  // Super admin has all permissions
  if (userRole === "super_admin") {
    return true;
  }

  // Add other role-based checks here
  return false;
}
