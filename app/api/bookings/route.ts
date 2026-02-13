import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";
import { createReminders } from "@/app/lib/reminder";

/* ===================== DB ===================== */

const getDb = async () => {
  const client = await clientPromise;
  return client.db("mydatabase");
};

const safeObjectId = (id?: string | null) =>
  id && ObjectId.isValid(id) ? new ObjectId(id) : null;

/* ===================== HELPERS ===================== */
function buildClassDateTime(dateStr: string, slot: string): Date {
  if (!dateStr || !slot) {
    throw new Error("Slot date or time missing");
  }

   // Extract ONLY start time
  const start = slot.split("to")[0].trim();
  const match = start.match(/^(\d{1,2}):(\d{2})\s?(am|pm)$/i);
  if (!match) {
    throw new Error(`Invalid slot date/time: ${dateStr} ${slot}`);
  }

  let hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);
  const period = match[3].toLowerCase();

  // Convert to 24-hour format
  if (period === "pm" && hour !== 12) hour += 12;
  if (period === "am" && hour === 12) hour = 0;

  const [year, month, day] = dateStr.split("-").map(Number);

  // 1. Create the date/time as if it's local IST time (user's intention)
  const localIST = new Date(year, month - 1, day, hour, minute, 0, 0);

  // 2. Subtract the IST offset to get the equivalent UTC time
  const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000; // 19800000 ms
  const utcTime = new Date(localIST.getTime() - IST_OFFSET_MS);

  if (isNaN(utcTime.getTime())) {
    throw new Error(`Invalid slot date/time: ${dateStr} ${slot}`);
  }

  // Debug log to confirm
  console.log(`[buildClassDateTime] Input: ${dateStr} ${slot} → Local IST: ${localIST.toISOString()} → UTC: ${utcTime.toISOString()}`);

  return utcTime;
}

/* ========================= GET ========================= */

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const { searchParams } = new URL(request.url);

    const filter: any = {};
    if (searchParams.get("course")) filter.course = searchParams.get("course");
    if (searchParams.get("batch")) filter.batch = searchParams.get("batch");

    const slotId = safeObjectId(searchParams.get("slotId"));
    if (slotId) filter.slotId = slotId;

    const applicationId = safeObjectId(searchParams.get("applicationId"));
    if (applicationId) filter.applicationId = applicationId;

    const studentId = safeObjectId(searchParams.get("studentId"));
    if (studentId) {
      filter.$or = [
        { studentId },
        { student: studentId },
        { studentId: studentId.toString() },
        { student: studentId.toString() },
      ];
    }

    if (!Object.keys(filter).length) {
      filter.status = { $ne: "cancelled" };
    }

    const bookings = await db
      .collection("bookings")
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({ success: true, bookings });
  } catch (err) {
    console.error("❌ GET /bookings error:", err);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}

/* ========================= POST ========================= */

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      slotId,
      studentId,
      email,
      course,
      batch,
      paymentDetails,
    } = body;

    if (!slotId || !studentId) {
      return NextResponse.json(
        { success: false, error: "slotId and studentId are required" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db();

    // Fetch slot
    const slot = await db.collection("slots").findOne({
      _id: new ObjectId(slotId),
      isActive: true,
    });

    if (!slot) {
      return NextResponse.json(
        { success: false, error: "Invalid or inactive slot" },
        { status: 404 }
      );
    }

    // Build correct datetime
    const classDateTime = buildClassDateTime(
      slot.date,
      slot.timeSlot
    );

    // Insert booking
    const bookingResult = await db.collection("bookings").insertOne({
      studentId: new ObjectId(studentId),
      slotId: slot._id,
      course,
      batch: batch || slot.batch,
      email,
      paymentDetails,
      status: "CONFIRMED",
      slotInfo: {
        date: slot.date,
        timeSlot: slot.timeSlot,
      },
      classDateTime,
      createdAt: new Date(),
    });

    // Create reminders (EventBridge + DB)
    await createReminders({
      db,
      bookingId: bookingResult.insertedId,
      studentId: new ObjectId(studentId),
      email,
      classDateTime,
    });

    return NextResponse.json({
      success: true,
      bookingId: bookingResult.insertedId.toString(),
    });
  } catch (err: any) {
    console.error("POST /bookings ERROR:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Server error" },
      { status: 500 }
    );
  }
}
