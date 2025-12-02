import { NextResponse } from "next/server";
import Event from "@/models/Event";
import { dbConnect } from "@/lib/dbConnect";

// GET - Fetch all events or filter by date range
export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("start");
    const endDate = searchParams.get("end");

    let query = {};

    // Filter by date range if provided
    if (startDate && endDate) {
      query = {
        $or: [
          {
            start: {
              $gte: new Date(startDate),
              $lte: new Date(endDate),
            },
          },
          {
            end: {
              $gte: new Date(startDate),
              $lte: new Date(endDate),
            },
          },
        ],
      };
    }

    const events = await Event.find(query).sort({ start: 1 });

    return NextResponse.json(
      {
        success: true,
        data: events,
        count: events.length,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching events:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch events",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

// POST - Create a new event
export async function POST(request) {
  try {
    await dbConnect();

    const body = await request.json();

    // Validate required fields
    if (!body.title || !body.start || !body.end) {
      return NextResponse.json(
        {
          success: false,
          message: "Title, start date, and end date are required",
        },
        { status: 400 }
      );
    }

    // Validate end date is after start date
    if (new Date(body.end) <= new Date(body.start)) {
      return NextResponse.json(
        {
          success: false,
          message: "End date must be after start date",
        },
        { status: 400 }
      );
    }

    const event = await Event.create(body);

    return NextResponse.json(
      {
        success: true,
        message: "Event created successfully",
        data: event,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating event:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to create event",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

// PUT - Update an event
export async function PUT(request) {
  try {
    await dbConnect(); // ✅ Fixed: was connectDB()

    const body = await request.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "Event ID is required",
        },
        { status: 400 }
      );
    }

    // Validate end date is after start date if both are provided
    if (updateData.start && updateData.end) {
      if (new Date(updateData.end) <= new Date(updateData.start)) {
        return NextResponse.json(
          {
            success: false,
            message: "End date must be after start date",
          },
          { status: 400 }
        );
      }
    }

    const event = await Event.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!event) {
      return NextResponse.json(
        {
          success: false,
          message: "Event not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Event updated successfully",
        data: event,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating event:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to update event",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

// DELETE - Delete an event
export async function DELETE(request) {
  try {
    await dbConnect(); // ✅ Fixed: was connectDB()

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "Event ID is required",
        },
        { status: 400 }
      );
    }

    const event = await Event.findByIdAndDelete(id);

    if (!event) {
      return NextResponse.json(
        {
          success: false,
          message: "Event not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Event deleted successfully",
        data: event,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error deleting event:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete event",
        error: error.message,
      },
      { status: 500 }
    );
  }
}