import OneSignal from "onesignal-node";
import { ONE_SIGNAL_APP_ID, ONE_SIGNAL_API_KEY } from "../config";
import { NextResponse } from "next/server";

const client = new OneSignal.Client(ONE_SIGNAL_APP_ID, ONE_SIGNAL_API_KEY);

export async function POST(req: Request) {
  try {
    const { employeeId, title, message } = await req.json();

    const notification = {
      app_id: ONE_SIGNAL_APP_ID,
      contents: { en: message },
      headings: { en: title },
      include_external_user_ids: [employeeId], // Target user by ID
    };

    await client.createNotification(notification);
    console.log("notification", notification);
    
    return NextResponse.json({ success: true, message: "Notification sent" });
  } catch (error) {
    console.error("OneSignal Error:", error);
    return NextResponse.json({ success: false, error: "Failed to send notification" }, { status: 500 });
  }
}
