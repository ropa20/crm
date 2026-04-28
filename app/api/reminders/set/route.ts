// app/api/reminders/set/route.ts
import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";
import { createOneTimeSchedule } from "@/app/lib/eventbridge";

export async function POST(req: Request) {
  try {
    const { employeeId, message, time, targetId, type } = await req.json();

    // Validate required fields
    if (!employeeId || !message || !time || !targetId || !type) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("mydatabase");

    // Fetch the employee's email
    let employeeEmail = "";
    if (employeeId && employeeId !== "admin") {
      const employee = await db.collection("employees").findOne({ _id: new ObjectId(employeeId) });
      if (employee) {
        employeeEmail = employee.email || employee.basicField?.email || "";
      }
    }

    // Build reminder document
    const reminder = {
      employeeId,
      message,
      time,
      createdAt: new Date(),
      notified: false,
      targetId: new ObjectId(targetId),
      type,
    };

    // Insert into reminders collection
    const { insertedId } = await db.collection("reminders").insertOne(reminder);
    if (!insertedId) {
      return NextResponse.json({ error: "Failed to create reminder" }, { status: 500 });
    }

    // Fetch the inserted reminder without targetId
    const createdReminder = await db.collection("reminders").findOne(
      { _id: insertedId },
      { projection: { targetId: 0 } }
    );
    if (!createdReminder) {
      return NextResponse.json({ error: "Failed to retrieve created reminder" }, { status: 500 });
    }

    // Determine which collection to update based on type
    let updateResult;
    if (type === "lead") {
      updateResult = await db.collection("student-database").updateOne(
        { _id: new ObjectId(targetId) },
        //@ts-ignore
        { $push: { reminders: createdReminder } }
      );
    } else if (type === "business") {
      updateResult = await db.collection("businesses").updateOne(
        { _id: new ObjectId(targetId) },
        //@ts-ignore
        { $push: { reminders: createdReminder } }
      );
    } else {
      return NextResponse.json({ error: "Invalid type. Must be 'lead' or 'business'." }, { status: 400 });
    }

    if (updateResult.modifiedCount === 0) {
      return NextResponse.json({ error: `Target ${type} not found` }, { status: 404 });
    }

    // ── Schedule AWS Lambda via EventBridge ──
    try {
      const reminderDate = new Date(time);
      if (reminderDate.getTime() > Date.now()) {
        const scheduleName = `emp-rem-${insertedId.toString()}`;
        const payload = {
          reminderId: insertedId.toString(),
          employeeId,
          employeeEmail,
          message,
          type: "EMPLOYEE_CALL_REMINDER",
          targetType: type,
          targetId: targetId
        };
        await createOneTimeSchedule(scheduleName, reminderDate, payload);
        console.log(`Scheduled EventBridge reminder ${scheduleName} for ${reminderDate.toISOString()}`);
      }
    } catch (scheduleErr) {
      console.error("Failed to schedule EventBridge reminder:", scheduleErr);
      // We don't fail the API call if EventBridge scheduling fails, to ensure DB state remains saved.
    }

    return NextResponse.json({ success: true, reminder: createdReminder });

  } catch (error: any) {
    console.error("Error adding reminder:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
