import { getServerSession } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function withAuth(handler) {
  return async (request, context) => {
    try {
      // Get the session
      const session = await getServerSession();

      // If no session exists, return unauthorized
      if (!session) {
        return NextResponse.json(
          { success: false, message: "Unauthorized" },
          { status: 401 }
        );
      }

      // Add the session to the request for use in the handler
      request.session = session;

      // Call the original handler
      return handler(request, context);
    } catch (error) {
      console.error("Auth middleware error:", error);
      return NextResponse.json(
        { success: false, message: "Authentication failed" },
        { status: 401 }
      );
    }
  };
}
