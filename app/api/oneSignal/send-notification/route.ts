import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";

export async function POST(req: Request) {
  try {
    const { employeeId, message, title } = await req.json();
    if (!employeeId || !message) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("mydatabase");
    const employee = await db.collection("employees").findOne({ _id: employeeId });
    if (!employee || !employee.playerId) {
      return NextResponse.json({ error: "No playerId found for this employee" }, { status: 400 });
    }

    // Call OneSignal REST API to send notification
    const response = await fetch("https://onesignal.com/api/v1/notifications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Basic ${process.env.ONESIGNAL_REST_API_KEY}`,
      },
      body: JSON.stringify({
        app_id: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID,
        headings: { en: title || "Reminder" },
        contents: { en: message },
        include_player_ids: [employee.playerId],
      }),
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(JSON.stringify(result));
    }
    return NextResponse.json({ success: true, result });
  } catch (error: any) {
    console.error("Error sending notification:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
