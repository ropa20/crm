import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

export async function POST(req: Request) {
  try {
    const { employeeId, message, time, leadId } = await req.json();

    if (!employeeId || !message || !time || !leadId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("mydatabase");

    // Step 1: Insert Reminder into "reminders" Collection with leadId
    const reminder = {
      employeeId,
      message,
      time,
      leadId: new ObjectId(leadId), // Store leadId for the two-way relation
      createdAt: new Date(),
      notified: false,
    };

    const reminderResult = await db.collection("reminders").insertOne(reminder);

    if (!reminderResult.insertedId) {
      return NextResponse.json({ error: "Failed to create reminder" }, { status: 500 });
    }

    // Step 2: Fetch the Newly Created Reminder (Exclude leadId in response)
    const createdReminder = await db.collection("reminders").findOne(
      { _id: new ObjectId(reminderResult.insertedId) },
      { projection: { leadId: 0 } } // Exclude leadId from the response, but it's stored in DB
    );

    if (!createdReminder) {
      return NextResponse.json({ error: "Failed to retrieve created reminder" }, { status: 500 });
    }

    // Step 3: Push the Reminder to "student-leads"
    const leadUpdateResult = await db.collection("student-leads").updateOne(
      { _id: new ObjectId(leadId) },
      //@ts-ignore
      { $push: { reminders: createdReminder } } // Push reminder object (without leadId)
    );

    if (leadUpdateResult.modifiedCount === 0) {
      return NextResponse.json({ error: "Lead not found or reminder not added" }, { status: 404 });
    }

    return NextResponse.json({ success: true, reminder: createdReminder });

  } catch (error: any) {
    console.error("Error adding reminder to lead:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
