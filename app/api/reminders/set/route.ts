import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

export async function POST(req: Request) {
  try {
    const { employeeId, message, time, entityId } = await req.json();

    if (!employeeId || !message || !time || !entityId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("mydatabase");

    const reminder = {
      employeeId,
      message,
      time,
      createdAt: new Date(),
      notified: false,
      entityId: new ObjectId(entityId),
    };

    // Step 1: Insert into "reminders"
    const reminderResult = await db.collection("reminders").insertOne(reminder);

    if (!reminderResult.insertedId) {
      return NextResponse.json({ error: "Failed to create reminder" }, { status: 500 });
    }

    // Step 2: Fetch inserted reminder (exclude entityId from the response)
    const createdReminder = await db.collection("reminders").findOne(
      { _id: reminderResult.insertedId },
      { projection: { entityId: 0 } }
    );

    if (!createdReminder) {
      return NextResponse.json({ error: "Failed to retrieve created reminder" }, { status: 500 });
    }

    // Step 3: Try updating student-leads
    const leadsUpdate = await db.collection("student-leads").updateOne(
      { _id: new ObjectId(entityId) },
      //@ts-ignore
      { $push: { reminders: createdReminder } }
    );

    if (leadsUpdate.modifiedCount > 0) {
      return NextResponse.json({ success: true, reminder: createdReminder });
    }

    // Step 4: If not in leads, try updating businesses
    const businessesUpdate = await db.collection("businesses").updateOne(
      { _id: new ObjectId(entityId) },
      //@ts-ignore
      { $push: { reminders: createdReminder } }
    );

    if (businessesUpdate.modifiedCount > 0) {
      return NextResponse.json({ success: true, reminder: createdReminder });
    }

    // Step 5: Fallback error
    return NextResponse.json({ error: "Entity not found in either collection" }, { status: 404 });

  } catch (error: any) {
    console.error("Error adding reminder:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
