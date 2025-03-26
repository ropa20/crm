import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";

export async function POST(req: Request) {
  try {
    const { employeeId, message } = await req.json();

    const client = await clientPromise;
    const db = client.db("mydatabase");

    const employee = await db.collection("employees").findOne({ _id: employeeId });

    if (!employee || !employee.playerId) {
      return NextResponse.json({ error: "Player ID not found" }, { status: 400 });
    }

    const response = await fetch("https://onesignal.com/api/v1/notifications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Basic ${process.env.ONESIGNAL_API_KEY}`,
      },
      body: JSON.stringify({
        app_id: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID,
        include_player_ids: [employee.playerId],
        contents: { en: message },
      }),
    });

    return NextResponse.json({ success: true, response });
  } catch (error) {
    return NextResponse.json({ error: "Failed to send notification" }, { status: 500 });
  }
}
