import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const employeeId = url.searchParams.get("employeeId");
  if (!employeeId) {
    return NextResponse.json({ error: "Missing employeeId" }, { status: 400 });
  }
  const client = await clientPromise;
  const db = client.db("mydatabase");
  const reminders = await db.collection("reminders").find({ employeeId }).sort({ time: 1 }).toArray();
  return NextResponse.json({ success: true, reminders });
}
