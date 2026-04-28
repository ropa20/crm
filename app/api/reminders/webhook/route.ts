import { NextResponse } from "next/server";
import { sendEmail } from "@/app/lib/ses";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

export async function POST(req: Request) {
  try {
    const payload = await req.json();
    console.log("[Reminder Webhook] Received payload:", payload);

    if (payload.type === "EMPLOYEE_CALL_REMINDER") {
      const { reminderId, employeeId, employeeEmail, message, targetType, targetId } = payload;

      if (employeeEmail) {
        // Send email via SES
        const subject = `Upcoming Call Reminder: ${message}`;
        const html = `
          <div style="font-family: sans-serif; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; border-radius: 8px;">
            <h2 style="color: #333;">Call Reminder</h2>
            <p>You have an upcoming reminder set in the system.</p>
            <div style="background: #f9f9f9; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <strong>Message:</strong> ${message}<br/>
              <strong>Type:</strong> ${targetType}<br/>
            </div>
            <p style="color: #666; font-size: 13px;">Please log in to the dashboard to take action.</p>
          </div>
        `;
        
        await sendEmail({
          to: employeeEmail,
          subject,
          html,
          from: process.env.SES_SENDER_EMAIL || "noreply@yastudy.com",
        });

        // Mark as notified in database
        if (reminderId) {
          const client = await clientPromise;
          const db = client.db("mydatabase");
          await db.collection("reminders").updateOne(
            { _id: new ObjectId(reminderId) },
            { $set: { notified: true } }
          );
        }
      }
      return NextResponse.json({ success: true, message: "Employee reminder processed" });
    }

    return NextResponse.json({ success: true, message: "Payload ignored (unknown type)" });
  } catch (error: any) {
    console.error("[Reminder Webhook] Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
