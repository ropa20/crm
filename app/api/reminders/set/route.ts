import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";

export async function POST(req: Request) {
  try {
    const { employeeId, message, time } = await req.json();
    
    if (!employeeId || !message || !time) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("mydatabase");

    const result = await db.collection("reminders").insertOne({
      employeeId,
      message,
      time: new Date(time),
    });

    return NextResponse.json({ success: true, reminderId: result.insertedId });
  } catch (error) {
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
