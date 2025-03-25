import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { playerId, title, message } = await req.json();
    const ONESIGNAL_APP_ID = process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID;
    const ONESIGNAL_API_KEY = process.env.ONESIGNAL_API_KEY;

    if (!ONESIGNAL_APP_ID || !ONESIGNAL_API_KEY) {
      throw new Error("OneSignal credentials are missing.");
    }

    const response = await fetch("https://onesignal.com/api/v1/notifications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${ONESIGNAL_API_KEY}`,
      },
      body: JSON.stringify({
        app_id: ONESIGNAL_APP_ID,
        include_player_ids: [playerId],
        headings: { en: title },
        contents: { en: message },
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`OneSignal Error: ${JSON.stringify(errorData)}`);
    }

    return NextResponse.json({ success: true, message: "Notification sent" });
  } catch (error : any) {
    console.error("OneSignal Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
