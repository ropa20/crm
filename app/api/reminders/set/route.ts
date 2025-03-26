import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";

export async function POST(req: Request) {
  try {
    const { employeeId, message, time } = await req.json();
    if (!employeeId || !message || !time) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const reminder = { employeeId, message, time, createdAt: new Date(), notified: false };
    const result = await db.collection("reminders").insertOne(reminder);
    return NextResponse.json({ success: true, reminderId: result.insertedId });
  } catch (error: any) {
    console.error("Error setting reminder:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
