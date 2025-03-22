import clientPromise from "@/app/lib/mongodb";
import { NextResponse } from "next/server";

export async function PATCH(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-database");

    // Update all documents where remark is ["$remark"]
    const result = await collection.updateMany(
      { remark: ["$remark"] }, // Find affected documents
      { $set: { remark: ["Couldn not load previous remark"] } } // Replace with default value
    );

    return NextResponse.json({
      success: true,
      message: "Fixed affected remarks successfully.",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error("Error fixing remarks:", error);
    return NextResponse.json(
      { error: "Failed to fix remarks" },
      { status: 500 }
    );
  }
}
