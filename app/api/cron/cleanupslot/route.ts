// app/api/cron/cleanupslot/route.ts

import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";

export const dynamic = "force-dynamic"; // required for cron jobs on Vercel

export async function GET(request: NextRequest) {
  // Protect the cron endpoint
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const client = await clientPromise;
    const db = client.db();

    // Get today in YYYY-MM-DD format (UTC)
    // If your dates are stored in IST, you may want to adjust this
    const today = new Date();
    today.setHours(0, 0, 0, 0); // start of today

    const todayStr = today.toISOString().split("T")[0]; // "2025-04-10"

    // Delete slots older than today
    const deleteResult = await db.collection("slots").deleteMany({
      date: { $lt: todayStr },
      // Optional filters you can enable:
      // isActive: true,
      // isBooked: false,
    });

    return NextResponse.json({
      success: true,
      deletedSlots: deleteResult.deletedCount,
      cleanedUpTo: todayStr,          // ← fixed: string instead of Date object
      runAt: new Date().toISOString(), // optional: when the cleanup ran
    });
  } catch (err: any) {
    console.error("[CRON cleanup-old-slots] failed:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Cleanup failed" },
      { status: 500 }
    );
  }
}
