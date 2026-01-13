// app/api/webhooks/phonepe/route.ts
import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

const getDb = async () => {
  const client = await clientPromise;
  return client.db("mydatabase");
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    console.log("[CRM-phonepe-webhook] Payment received:", body);

    // Extract merchantOrderId (which = applicationId from website)
    const merchantOrderId = 
      body?.merchantOrderId || 
      body?.data?.merchantOrderId || 
      body?.orderId;

    if (!merchantOrderId) {
      console.log("[CRM-webhook] No merchantOrderId");
      return NextResponse.json({ success: true });
    }

    const db = await getDb();

    // 1. Find application by merchantOrderId
    const application = await db.collection("applications").findOne({
      $or: [
        { _id: new ObjectId(merchantOrderId) },
        { "payment.merchantOrderId": merchantOrderId },
        { "payment.transactionId": merchantOrderId }
      ]
    });

    if (!application) {
      console.log("[CRM-webhook] Application not found:", merchantOrderId);
      return NextResponse.json({ success: true });
    }

    // 2. Check payment status
    const paymentDetails = application.payment || {};
    const isSuccess = paymentDetails.status === "SUCCESS";

    if (!isSuccess) {
      console.log("[CRM-webhook] Payment failed:", merchantOrderId);
      return NextResponse.json({ success: true });
    }

    // 3. German courses only
    const germanCourses = ["german", "ielts", "german demo"];
    if (!germanCourses.includes(application.course)) {
      console.log("[CRM-webhook] Not German course:", application.course);
      return NextResponse.json({ success: true });
    }

    // 4. Find first available slot
    const slots = await db.collection("slots").find({
      course: application.course,
      isActive: true
    }).sort({ date: 1 }).limit(1).toArray();

    if (slots.length === 0) {
      console.log("[CRM-webhook] No slots for:", application.course);
      return NextResponse.json({ success: true });
    }

    const slot = slots[0];

    // 5. Check if already booked (prevent duplicates)
    const existingBooking = await db.collection("bookings").findOne({
      applicationId: new ObjectId(application._id),
      status: { $ne: "cancelled" }
    });

    if (existingBooking) {
      console.log("[CRM-webhook] Already booked:", application.name);
      return NextResponse.json({ success: true });
    }

    // 6. Auto-create student + booking
    const bookingPayload = {
      course: application.course,
      slotId: slot._id.toString(),
      batch: slot.batch || null,
      email: application.email,
      phoneNumber: application.phoneNumber || application.mobile,
      name: application.name || application.studentName,
      paymentDetails: {
        transactionId: paymentDetails.transactionId || merchantOrderId,
        amount: paymentDetails.amount,
        status: "success",
        gateway: "phonepe"
      },
      applicationId: application._id.toString()
    };

    // Call bookings API (use relative URL for internal call)
    const crmBaseUrl = process.env.NEXT_PUBLIC_BASE_URL || process.env.BASE_URL || 'http://localhost:3000';
    const bookingResponse = await fetch(`${crmBaseUrl}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bookingPayload)
    });

    const bookingResult = await bookingResponse.json();

    if (bookingResult.success) {
      console.log(`✅ [CRM-webhook] Student created: ${application.name} | Slot: ${slot.date} @ ${slot.timeSlot}`);
    } else {
      console.error("[CRM-webhook] Booking failed:", bookingResult);
    }

    return NextResponse.json({ success: true });

  } catch (err) {
    console.error("[CRM-phonepe-webhook] Error:", err);
    return NextResponse.json({ success: true }); // Always acknowledge webhook
  }
}
