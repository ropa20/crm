import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

export async function PUT(req: Request) {
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid reminder ID" }, { status: 400 });
    }

    const { message, time, notified } = await req.json();

    // Prepare the update object
    const updateFields: Record<string, any> = {};
    if (message !== undefined) updateFields.message = message;
    if (time !== undefined) updateFields.time = time;
    if (notified !== undefined) updateFields.notified = notified;

    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json({ error: "No fields to update" }, { status: 400 });
    }

    const dbClient = await clientPromise;
    const db = dbClient.db("mydatabase");

    const remindersCollection = db.collection("reminders");
    const leadsCollection = db.collection("student-leads");
    const businessesCollection = db.collection("businesses");

    // Step 1: Find the original reminder
    const existingReminder = await remindersCollection.findOne({ _id: new ObjectId(id) });
    if (!existingReminder) {
      return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
    }

    // Step 2: Update reminder in the reminders collection
    const updateResult = await remindersCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateFields }
    );

    if (updateResult.modifiedCount === 0) {
      return NextResponse.json({ error: "No changes made" }, { status: 404 });
    }

    // Step 3: Reflect change in either leads or businesses
    const updatedReminder = { ...existingReminder, ...updateFields };
    const entityId = existingReminder.entityId;

    let leadUpdate = await leadsCollection.updateOne(
      { "reminders._id": new ObjectId(id) },
      { $set: { "reminders.$": updatedReminder } }
    );

    if (leadUpdate.modifiedCount === 0) {
      const businessUpdate = await businessesCollection.updateOne(
        { "reminders._id": new ObjectId(id) },
        { $set: { "reminders.$": updatedReminder } }
      );

      if (businessUpdate.modifiedCount === 0) {
        return NextResponse.json({ warning: "Reminder updated, but not reflected in lead or business" }, { status: 200 });
      }
    }

    return NextResponse.json({ message: "Reminder updated successfully" }, { status: 200 });

  } catch (error) {
    console.error("Error updating reminder:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid reminder ID" }, { status: 400 });
    }

    const dbClient = await clientPromise;
    const db = dbClient.db("mydatabase");
    const remindersCollection = db.collection("reminders");
    const leadsCollection = db.collection("student-leads");

    // Delete the reminder
    const result = await remindersCollection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
    }

    // Remove the reminder from any leads that contain it
    await leadsCollection.updateMany(
      { "reminders._id": new ObjectId(id) },
      //@ts-ignore
      { $pull: { reminders: { _id: new ObjectId(id) } } }
    );

    return NextResponse.json({ message: "Reminder deleted successfully" }, { status: 200 });
  } catch (error) {
    console.error("Error deleting reminder:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
