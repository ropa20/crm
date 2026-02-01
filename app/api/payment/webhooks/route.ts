// CRM PhonePe Webhook – Course Family Aware (German A1/A2/B1 supported)

import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";
import { createReminders } from "@/app/lib/reminder"; 

const getDb = async () => {
  const client = await clientPromise;
  return client.db("mydatabase");
};

function normalizeCourse(course: string) {
  const raw = course.toLowerCase().replace(/_/g, " ").trim();

  const parts = raw.split(" ");

  return {
    raw,                            // "german a1"
    family: parts[0],               // "german"
    level: parts.length > 1 ? parts[1].toUpperCase() : null, // "A1"
    label: course                   // Original label
  };
}

// Reused from bookings API (move to shared utils if preferred)
function buildClassDateTime(dateStr: string, slot: string): Date {
  if (!dateStr || !slot) {
    throw new Error("Slot date or time missing");
  }

  // Extract ONLY start time
  const start = slot.split("to")[0].trim(); // "07:00 pm"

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

  const date = new Date(year, month - 1, day, hour, minute, 0, 0);

  if (isNaN(date.getTime())) {
    throw new Error(`Invalid slot date/time: ${dateStr} ${slot}`);
  }

  return date;
}

export async function POST(req: NextRequest) {
  try {
    // 1️⃣ Validate internal source
    const source = req.headers.get("x-source");
    const secret = req.headers.get("x-webhook-secret");

    if (
      source !== "yastudy-website" ||
      secret !== process.env.CRM_WEBHOOK_SECRET
    ) {
      console.warn("[CRM] Unauthorized webhook");
      return NextResponse.json({ success: true });
    }

    // 2️⃣ Read payload
    const body = await req.json();
    const {
      merchantOrderId,
      paymentStatus,
      name,
      email,
      phone,
      course,
      slotId
    } = body;

    if (paymentStatus !== "SUCCESS") {
      return NextResponse.json({ success: true });
    }

    if (!course || !email) {
      console.warn("[CRM] Missing course or email");
      return NextResponse.json({ success: true });
    }

    // 3️⃣ Normalize & validate course
    const courseData = normalizeCourse(course);

    const allowedCourseFamilies = ["german", "ielts"];

    if (!allowedCourseFamilies.includes(courseData.family)) {
      console.warn("[CRM] Course not allowed:", course);
      return NextResponse.json({ success: true });
    }

    const db = await getDb();

    // 4️⃣ Resolve / Create Student (email unique)
    let student = await db.collection("students").findOne({ email });

    if (!student) {
      const insertRes = await db.collection("students").insertOne({
        name,
        email,
        phone,
        courseFamily: courseData.family,
        source: "yastudy.com",
        createdAt: new Date()
      });

      student = { _id: insertRes.insertedId };
      console.log("👤 [CRM] Student created:", email);
    }

    // 5️⃣ Prevent duplicate booking
    const existingBooking = await db.collection("bookings").findOne({
      merchantOrderId
    });

    if (existingBooking) {
      console.log("⚠️ [CRM] Booking already exists:", merchantOrderId);
      return NextResponse.json({ success: true });
    }

    // 6️⃣ Create booking (LEVEL AWARE)
    const bookingInsert = await db.collection("bookings").insertOne({
      studentId: student._id,
      merchantOrderId,
      courseFamily: courseData.family,   // german / ielts
      courseLevel: courseData.level,     // A1 / A2 / B1 / null
      courseLabel: courseData.label,     // "German A1"
      slotId: slotId ? new ObjectId(slotId) : null,
      source: "phonepe",
      createdAt: new Date()
    });

    console.log(
      `✅ [CRM] Booking created → ${email} | ${courseData.family.toUpperCase()} ${courseData.level || ""}`
    );

    // 7️⃣ NEW: Schedule reminders if slotId provided
    if (slotId) {
      // Fetch slot details
      const slot = await db.collection("slots").findOne({
        _id: new ObjectId(slotId),
        isActive: true,
      });

      if (slot) {
        // Build classDateTime
        const classDateTime = buildClassDateTime(slot.date, slot.timeSlot);

        // Update booking with slotInfo and classDateTime
        await db.collection("bookings").updateOne(
          { _id: bookingInsert.insertedId },
          {
            $set: {
              slotInfo: {
                date: slot.date,
                timeSlot: slot.timeSlot,
              },
              classDateTime,
              batch: slot.batch, // If batch is available in slot
            }
          }
        );

        // Schedule reminders
        await createReminders({
          db,
          bookingId: bookingInsert.insertedId,
          studentId: student._id,
          email,
          classDateTime,
        });

        console.log(`✅ [CRM] Reminders scheduled for booking: ${merchantOrderId}`);
      } else {
        console.warn(`[CRM] Slot not found for id: ${slotId} - Skipping reminders`);
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[CRM-phonepe-webhook] Error:", err);
    return NextResponse.json({ success: true });
  }
}
