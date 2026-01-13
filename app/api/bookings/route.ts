// app/api/bookings/route.ts
import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

const getDb = async () => {
  const client = await clientPromise;
  return client.db("mydatabase");
};

const safeObjectId = (idString: string | null | undefined): ObjectId | null => {
  if (!idString || typeof idString !== "string") return null;
  return ObjectId.isValid(idString) ? new ObjectId(idString) : null;
};

// GET – Fetch bookings
export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const { searchParams } = new URL(request.url);

    const course = searchParams.get("course");
    const batch = searchParams.get("batch");
    const slotId = searchParams.get("slotId");
    const studentIdParam = searchParams.get("studentId");
    const applicationId = searchParams.get("applicationId");

    const filter: any = {};

    if (course) filter.course = course;
    if (batch) filter.batch = batch;

    const validSlotId = safeObjectId(slotId);
    if (validSlotId) filter.slotId = validSlotId;

    const validAppId = safeObjectId(applicationId);
    if (validAppId) filter.applicationId = validAppId;

    // ────────────────────────────────────────────────
    // STUDENT FILTER – support both common field names
    // Many manual inserts / old code use "student" instead of "studentId"
    // ────────────────────────────────────────────────
    const studentIdInput = studentIdParam;
    const oid = safeObjectId(studentIdInput);

    if (oid) {
      filter.$or = [
        { studentId: oid },           // the field your POST uses
        { student: oid },             // very common alternative
        { student: studentIdInput },  // in case someone stored string
        { studentId: studentIdInput } // string fallback (rare but possible)
      ];
    }

    // Default filter when no params → show active bookings
    if (Object.keys(filter).length === 0) {
      filter.status = { $ne: "cancelled" };
    }

    console.log("🔍 Bookings GET filter:", JSON.stringify(filter, null, 2));
    console.log("   studentId param received:", studentIdInput);

    const bookings = await db
      .collection("bookings")
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    // For extra visibility during debugging
    console.log(`   → Found ${bookings.length} booking(s)`);

    return NextResponse.json({
      success: true,
      bookings: bookings || [],
      filterUsed: filter,
      totalCount: bookings.length,
      queriedStudentId: studentIdInput || null,
    });

  } catch (err) {
    console.error("❌ GET /bookings error:", err);
    return NextResponse.json(
      {
        success: false,
        bookings: [],
        error: "Server error",
      },
      { status: 500 }
    );
  }
}

// POST – Auto-create student + booking from payment

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    const body = await request.json();

    const { course, slotId, email, phoneNumber, name, paymentDetails, applicationId, batch } = body;

    if (!course || !slotId) {
      return NextResponse.json({ error: "Course and slotId required" }, { status: 400 });
    }

    // 1. Validate slot
    const slot = await db.collection("slots").findOne({
      _id: new ObjectId(slotId),
      isActive: true,
    });

    if (!slot) {
      return NextResponse.json({ error: "Invalid slot" }, { status: 404 });
    }

    // 2. Check double booking
    const existingBooking = await db.collection("bookings").findOne({
      slotId: new ObjectId(slotId),
      status: { $ne: "cancelled" },
    });
    
    if (existingBooking) {
      return NextResponse.json({ error: "Slot already booked" }, { status: 409 });
    }

    // 3. Get application data (if provided)
    let application = null;
    if (applicationId) {
      application = await db.collection("applications").findOne({
        _id: new ObjectId(applicationId),
      });
    }

    // 4. Create student data
    const studentData = {
      name: name || application?.name || application?.studentName || "Student",
      email: email || application?.email || "",
      phoneNumber: phoneNumber || application?.phoneNumber || application?.mobile || "",
      course,
      paymentStatus: "paid",
      createdAt: new Date(),
      source: "phonepe_payment",
      ...(application && { applicationId: new ObjectId(application._id) }),
    };

    // 5. Find or create student
    let studentId: string;
    const existingStudent = await db.collection("students").findOne({
      $or: [
        { email: studentData.email, phoneNumber: studentData.phoneNumber },
        { applicationId: application?._id },
      ],
    });

    if (existingStudent) {
      studentId = existingStudent._id.toString();
    } else {
      const result = await db.collection("students").insertOne({
        ...studentData,
        batches: [
          {
            id: batch || slot.batch || slot._id.toString(),
            name: batch || slot.batch || "Auto-batch",
            schedules: [{ day: slot.date, time: slot.timeSlot }],
          },
        ],
      });
      studentId = result.insertedId.toString();
    }

    // 6. Create booking
    const bookingResult = await db.collection("bookings").insertOne({
      course,
      batch: batch || slot.batch || null,
      slotId: new ObjectId(slotId),
      studentId: new ObjectId(studentId), // ← consistent field name
      ...(application && { applicationId: new ObjectId(application._id) }),
      paymentDetails: paymentDetails || null,
      status: "confirmed",
      createdAt: new Date(),
      slotInfo: { date: slot.date, timeSlot: slot.timeSlot },
    });

    return NextResponse.json({
      success: true,
      bookingId: bookingResult.insertedId.toString(),
      studentId,
      message: "Student and booking created successfully",
    });
  } catch (err) {
    console.error("POST /bookings error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}