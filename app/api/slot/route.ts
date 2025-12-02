// app/api/slots/route.ts
import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";
import jwt from "jsonwebtoken"; // Fixed import

const JWT_SECRET = process.env.JWT_SECRET || "fallback-secret-key-please-change-in-env";

// Helper to get database
const getDb = async () => {
  const client = await clientPromise;
  return client.db(); // Make sure your DB name is set in .env or default
};

// GET - Public: Fetch all active slots (Website + CRM)
// GET - Public: Fetch slots (supports ?course=GERMAN&batch=A1)
export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const { searchParams } = new URL(request.url);
    const course = searchParams.get("course");
    const batch = searchParams.get("batch"); // New: A1, A2, B1

    const filter: any = { isActive: true };

    if (course && ["IELTS", "GERMAN"].includes(course)) {
      filter.course = course;
    }

    if (batch && ["A1", "A2", "B1"].includes(batch)) {
      filter.batch = batch;
    }

    const slots = await db.collection("slots").find(filter).sort({ date: 1 }).toArray();

    const formattedSlots = slots.map((slot: any) => {
      const dateObj = new Date(slot.date);
      const day = dateObj.getDate();
      const month = dateObj.toLocaleString("en-GB", { month: "long" });
      const year = dateObj.getFullYear();
      const suffix = ["th", "st", "nd", "rd"][(day % 10 < 4 ? day % 10 : 0)] || "th";
      const displayDate = `${day}${suffix} ${month} ${year}`;

      const batchLabel = slot.batch ? ` ${slot.batch}` : "";
      return {
        _id: slot._id.toString(),
        course: slot.course,
        batch: slot.batch || null,
        date: slot.date,
        timeSlot: slot.timeSlot,
        display: `${displayDate} - ${slot.timeSlot} (${slot.course}${batchLabel})`,
      };
    });

    return NextResponse.json({ success: true, slots: formattedSlots });
  } catch (error: any) {
    console.error("GET /api/slots error:", error);
    return NextResponse.json({ success: false, message: "Failed to fetch slots" }, { status: 500 });
  }
}

// POST - Add slot with batch
export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const token = authHeader.split(" ")[1];
    try {
      jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return NextResponse.json({ success: false, message: "Invalid token" }, { status: 403 });
    }

    const db = await getDb();
    const body = await request.json();
    const { course, date, timeSlot, batch } = body;

    if (!course || !date || !timeSlot) {
      return NextResponse.json({ success: false, message: "course, date, timeSlot required" }, { status: 400 });
    }

    if (!["IELTS", "GERMAN"].includes(course)) {
      return NextResponse.json({ success: false, message: "Invalid course" }, { status: 400 });
    }

    // For German, batch is required
    if (course === "GERMAN" && !["A1", "A2", "B1"].includes(batch)) {
      return NextResponse.json({ success: false, message: "German requires batch: A1, A2, or B1" }, { status: 400 });
    }

    const duplicateFilter: any = { course, date, timeSlot, isActive: true };
    if (batch) duplicateFilter.batch = batch;

    const exists = await db.collection("slots").findOne(duplicateFilter);
    if (exists) {
      return NextResponse.json({ success: false, message: "Slot already exists" }, { status: 409 });
    }

    const result = await db.collection("slots").insertOne({
      course,
      batch: course === "GERMAN" ? batch : null,
      date,
      timeSlot,
      isActive: true,
      createdAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      message: "Slot added",
      slot: { _id: result.insertedId.toString(), course, batch, date, timeSlot },
    }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
// DELETE - Protected: Delete slot by ID (CRM only)
export async function DELETE(request: NextRequest) {
  try {
    // JWT Verification
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const token = authHeader.split(" ")[1];
    try {
      jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return NextResponse.json(
        { success: false, message: "Invalid token" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Valid slot ID is required" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const result = await db.collection("slots").deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { success: false, message: "Slot not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, message: "Slot deleted successfully" },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("DELETE /api/slots error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 }
    );
  }
}