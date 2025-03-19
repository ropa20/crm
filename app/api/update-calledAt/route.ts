import clientPromise from "@/app/lib/mongodb";
import { NextResponse } from "next/server";

export async function PATCH(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-leads");

    // This updateMany call filters to update only documents where calledAt is a string.
    // If calledAt is already an array, it will not match the filter.
    const result = await collection.updateMany(
      { calledAt: { $type: "string" } },
      [{ $set: { calledAt: ["$calledAt"] } }]
    );

    return NextResponse.json({
      success: true,
      message:
        "Documents updated successfully. Only documents with calledAt as a string were updated.",
      result,
    });
  } catch (error) {
    console.error("Error updating documents:", error);
    return NextResponse.json(
      { error: "Failed to update documents" },
      { status: 500 }
    );
  }
}
