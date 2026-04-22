import { NextRequest, NextResponse } from "next/server";
import clientPromise from "../../../lib/mongodb";
import { ObjectId } from "mongodb";

async function getEmployeesCollection() {
  const client = await clientPromise;
  const db = client.db("mydatabase");
  return db.collection("employees");
}

// PATCH /api/employees/wifi-lock?id=xxx
// Body: { wifiLockEnabled: boolean, officeIp?: string }
export async function PATCH(request: NextRequest) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");

  if (!id || !ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid or missing ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const { wifiLockEnabled, officeIp } = body;

    const updateFields: Record<string, any> = { wifiLockEnabled };
    if (officeIp !== undefined) {
      updateFields.officeIp = officeIp;
    }

    const collection = await getEmployeesCollection();
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "WiFi Lock settings updated successfully" });
  } catch (error) {
    console.error("Failed to update WiFi Lock:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
