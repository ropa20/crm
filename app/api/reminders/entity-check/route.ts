import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid reminder ID" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("mydatabase");

    const reminder = await db.collection("reminders").findOne({ _id: new ObjectId(id) });

    if (!reminder) {
      return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
    }

    if (reminder.entityId) {
      const isLead = await db.collection("student-leads").findOne({ _id: new ObjectId(reminder.entityId) });
      if (isLead) return NextResponse.json({ entityType: "lead" });
      
      const isBusiness = await db.collection("businesses").findOne({ _id: new ObjectId(reminder.entityId) });
      if (isBusiness) return NextResponse.json({ entityType: "business" });
    }

    return NextResponse.json({ entityType: null }, { status: 404 });
  } catch (error) {
    console.error("Error checking entity type:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
