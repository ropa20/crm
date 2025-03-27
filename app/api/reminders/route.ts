import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/app/lib/mongodb";

export async function PUT(req: Request) {
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid reminder ID" }, { status: 400 });
    }

    const { message, time, notified } = await req.json();

    // Prepare the update object dynamically
    const updateFields: Record<string, any> = {};
    if (message !== undefined) updateFields.message = message;
    if (time !== undefined) updateFields.time = time;
    if (notified !== undefined) updateFields.notified = notified;

    // Ensure at least one field is provided
    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json({ error: "No fields to update" }, { status: 400 });
    }

    const dbClient = await clientPromise;
    const db = dbClient.db("mydatabase"); // Change this to your actual database name
    const remindersCollection = db.collection("reminders");

    const result = await remindersCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateFields }
    );

    if (result.modifiedCount === 0) {
      return NextResponse.json({ error: "Reminder not found or no changes made" }, { status: 404 });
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
    const db = dbClient.db("mydatabase"); // Change this to your actual database name
    const remindersCollection = db.collection("reminders");

    const result = await remindersCollection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Reminder deleted successfully" }, { status: 200 });
  } catch (error) {
    console.error("Error deleting reminder:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
