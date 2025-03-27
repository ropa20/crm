import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const employeeId = url.searchParams.get("employeeId");

  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");

    // If employeeId is present, filter by employeeId; otherwise, return all reminders
    const query = employeeId ? { employeeId } : {};

    const reminders = await db.collection("reminders").find(query).sort({ time: 1 }).toArray();

    return NextResponse.json({ success: true, reminders });
  } catch (error) {
    console.error("Error fetching reminders:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
