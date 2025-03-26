import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/app/lib/mongodb";

export async function PUT(req: Request) {
    const url = new URL(req.url);
    const id = url.searchParams.get("id");  
    try {
    const dbClient = await clientPromise;
    const db = dbClient.db("mydatabase"); // Change this to your actual database name
    const remindersCollection = db.collection("reminders");

    const { notified } = await req.json();
    
    //@ts-ignore
    if (!ObjectId.isValid(id )) {
      return NextResponse.json({ error: "Invalid reminder ID" }, { status: 400 });
    }

    // Update reminder to mark as notified
    const result = await remindersCollection.updateOne(
    //@ts-ignore
      { _id: new ObjectId(id) },
      { $set: { notified: notified } }
    );

    if (result.modifiedCount === 0) {
      return NextResponse.json({ error: "Reminder not found or already updated" }, { status: 404 });
    }

    return NextResponse.json({ message: "Reminder updated successfully" }, { status: 200 });
  } catch (error) {
    console.error("Error updating reminder:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
