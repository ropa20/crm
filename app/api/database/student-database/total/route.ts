import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/app/lib/mongodb";

// Handle GET requests to fetch all students or a specific student by ID
export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-database");

    const url = new URL(request.url);
    const status = url.searchParams.get("status") || "ALL"; // Default to "ALL" if no status is provided
    const searchTerm = url.searchParams.get("searchTerm"); // Single search term

    // Initialize the query object
    let query: any = {};

    // Build the query based on the provided filters (status, searchTerm)
    if (status !== "ALL") {
      if (status === "TRANSFER") {
        query.transferAt = { $exists: true }; // Only fetch records with the 'transferAt' field
      } else {
        query.status = status;
      }
    }

    // If a search term is provided, search across name, phoneNumber, and email
    if (searchTerm) {
      query.$or = [
        { name: { $regex: searchTerm, $options: "i" } }, // Case-insensitive search for name
        { phoneNumber: { $regex: searchTerm, $options: "i" } }, // Case-insensitive search for phoneNumber
        { email: { $regex: searchTerm, $options: "i" } }, // Case-insensitive search for email
      ];
    }

    // Fetch students by the query with pagination
    const students = await collection.find(query).toArray();

    // Check if students are found
    if (students.length === 0) {
      return NextResponse.json([], { status: 200 });
    }

    // Return the students along with pagination info (total count)
    const totalCount = await collection.countDocuments(query);

    return NextResponse.json({
      students,
      totalCount,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

