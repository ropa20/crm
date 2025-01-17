import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/app/lib/mongodb";

export async function POST(request : any) {
  try {
    // Parse the request body
    const body = await request.json();
    const { to, ids } = body;

    // Validate input
    if (!to || typeof to !== "object" || Array.isArray(to)) {
      return NextResponse.json({ error: "Invalid 'to' object" }, { status: 400 });
    }
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) {
      return NextResponse.json({ error: "Invalid 'ids' array" }, { status: 400 });
    }

    // Connect to MongoDB
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-leads");

    // Convert string IDs to ObjectId
    const objectIds = ids.map((id) => new ObjectId(id));

    // Update all matching documents
    const result = await collection.updateMany(
      { _id: { $in: objectIds } }, // Filter: Match documents with IDs in the array
      { $set: { to: to } } // Update: Apply the 'to' object to matching documents
    );

    // Respond with the result
    return NextResponse.json({
      message: "Documents updated successfully",
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error("Error updating documents:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
