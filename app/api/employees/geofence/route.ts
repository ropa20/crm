import { NextResponse } from "next/server";
import clientPromise from "../../../lib/mongodb";
import { ObjectId } from "mongodb";

async function getEmployeesCollection() {
  const client = await clientPromise;
  const db = client.db("mydatabase");
  return db.collection("employees");
}

// PATCH /api/employees/geofence?id=xxx
// Body: { geofenceEnabled: boolean, officeLocation?: { lat, lng, radiusMeters } }
export async function PATCH(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");

  if (!id || !ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid or missing ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const { geofenceEnabled, officeLocation } = body;

    const updateFields: Record<string, any> = { geofenceEnabled };
    if (officeLocation) {
      updateFields.officeLocation = officeLocation;
    }

    const collection = await getEmployeesCollection();
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Geofence settings updated successfully" });
  } catch (error) {
    console.error("Failed to update geofence:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
