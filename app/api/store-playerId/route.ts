import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";

export async function POST(req: Request) {
  try {
    const { employeeId, playerId } = await req.json();

    if (!employeeId || !playerId) {
      return NextResponse.json({ success: false, error: "Missing employeeId or playerId" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db(); // Use default DB from `MONGODB_URI`
    const employeesCollection = db.collection("employees");

    // ✅ Store or update playerId for the employeeId
    await employeesCollection.updateOne(
      { employeeId }, // Find by employeeId
      { $set: { playerId } }, // Update or insert playerId
      { upsert: true } // Create if not exists
    );

    return NextResponse.json({ success: true, message: "Player ID stored successfully" });
  } catch (error: any) {
    console.error("Error storing Player ID:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
