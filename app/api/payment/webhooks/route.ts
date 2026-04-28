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
    raw, // "german a1"
    family: parts[0], // "german"
    level: parts.length > 1 ? parts[1].toUpperCase() : null, // "A1"
    label: course // Original label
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

export async function POST(req: NextRequest) {
  try {
    // 1. Validate internal source
    const source = req.headers.get("x-source");
    const secret = req.headers.get("x-webhook-secret");
    if (source !== "yastudy-website" || secret !== process.env.CRM_WEBHOOK_SECRET) {
      console.warn("[CRM] Unauthorized webhook");
      return NextResponse.json({ success: true });
    }

    // 2. Read payload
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

    console.log("[CRM] Received webhook payload:", JSON.stringify(body, null, 2));
    console.log("[CRM] Received slotId:", slotId, "type:", typeof slotId);

    if (paymentStatus !== "SUCCESS") {
      return NextResponse.json({ success: true });
    }

    if (!course || !email) {
      console.warn("[CRM] Missing course or email");
      return NextResponse.json({ success: true });
    }

    // 3. Normalize & validate course
    const courseData = normalizeCourse(course);
    const allowedCourseFamilies = ["german", "ielts"];
    if (!allowedCourseFamilies.includes(courseData.family)) {
      console.warn("[CRM] Course not allowed:", course);
      return NextResponse.json({ success: true });
    }

    const db = await getDb();

    // 4. Resolve / Create Student (email unique)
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

    // FIX: Use UPSERT instead of early return on duplicate
    const bookingResult = await db.collection("bookings").updateOne(
      { merchantOrderId },
      {
        $setOnInsert: {
          studentId: student._id,
          courseFamily: courseData.family,
          courseLevel: courseData.level,
          courseLabel: courseData.label,
          slotId: slotId ? new ObjectId(slotId) : null,
          source: "phonepe",
          status: "CONFIRMED",
          createdAt: new Date()
        },
        $set: {
          updatedAt: new Date(),
          // Optional: always update status on success
          paymentStatus: "SUCCESS"
        }
      },
      { upsert: true }
    );

    if (bookingResult.matchedCount > 0) {
      console.log("⚠️ [CRM] Booking already existed, updated:", merchantOrderId);
    } else {
      console.log("✅ [CRM] New booking created:", merchantOrderId);
    }

    // Get the booking document
    const booking = await db.collection("bookings").findOne({ merchantOrderId });
    if (!booking) {
      console.error("[CRM] Failed to find/create booking");
      return NextResponse.json({ success: true });
    }

    // 6. Handle slot & reminders
    if (slotId) {
      console.log("[CRM] slotId provided:", slotId);

      let parsedObjectId;
      try {
        parsedObjectId = new ObjectId(slotId);
        console.log("[CRM] Parsed slotId to ObjectId:", parsedObjectId.toString());
      } catch (err) {
        console.error("[CRM] Invalid slotId format (cannot create ObjectId):", slotId, err);
        // You can decide: continue without reminders or fail the webhook
        return NextResponse.json({ success: true });
      }

      // IMPORTANT: removed isActive: true filter (or keep it commented)
      const slot = await db.collection("slots").findOne({
        _id: parsedObjectId,
        // isActive: true,   // ← Comment this out if slots are not being found
      });

      if (slot) {
        console.log("[CRM] Slot found:", {
          id: slot._id.toString(),
          date: slot.date,
          timeSlot: slot.timeSlot,
          batch: slot.batch,
          batchLevel: slot.batchLevel,
          isActive: slot.isActive ?? "not set"
        });

        const classDateTime = buildClassDateTime(slot.date, slot.timeSlot); // Build classDateTime

        // Update booking with slot details
        await db.collection("bookings").updateOne(
          { _id: booking._id },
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

        console.log("[CRM] Booking updated with slotInfo and classDateTime");

        // Schedule reminders
        await createReminders({
          db,
          bookingId: booking._id,
          studentId: student._id,
          email,
          classDateTime,
        });

        console.log(`✅ [CRM] Reminders scheduled for booking: ${merchantOrderId}`);
      } else {
        console.warn(`[CRM] Slot NOT FOUND for id: ${slotId}`);

        // Debug: show recent/active slots to compare
        const recentSlots = await db.collection("slots")
          .find({})
          .sort({ createdAt: -1 })
          .limit(10)
          .toArray();

        console.log("[CRM DEBUG] Recent slots (last 10):", recentSlots.map(s => ({
          id: s._id.toString(),
          date: s.date,
          timeSlot: s.timeSlot,
          batchLevel: s.batchLevel,
          isActive: s.isActive ?? "unknown",
          createdAt: s.createdAt?.toISOString()
        })));
      }
    } else {
      console.log("[CRM] No slotId provided in webhook → no reminders scheduled");
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[CRM-phonepe-webhook] Error:", err);
    return NextResponse.json({ success: true });
  }
}
