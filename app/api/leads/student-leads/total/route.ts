import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/app/lib/mongodb";

// Handle GET requests to fetch all students or a specific student by ID
export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-leads");

    const url = new URL(request.url);
    const status = url.searchParams.get("status") || "ALL"; // Default to "ALL" if no status is provided
    const searchTerm = url.searchParams.get("searchTerm"); // Single search term
    const page = parseInt(url.searchParams.get("page") || "1", 10); // Default to page 1
    const limit = parseInt(url.searchParams.get("limit") || "10", 10); // Default to 10 records per page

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

    // Fetch total counts for all statuses
    const totalCountsByStatus = await collection.aggregate([
      {
        $group: {
          _id: {
            status: "$status",
          },
          count: { $sum: 1 },
        },
      },
    ]).toArray();

    // Ensure we have all statuses in the counts (even if some have 0)
    const defaultStatuses = ["INTERESTED", "FOLLOW UP"];
    const formattedCounts = defaultStatuses.map((status) => {
      const found = totalCountsByStatus.find((item) => item._id.status === status);
      return { status, count: found?.count || 0 };
    });

    // Total count for the filtered query
    const filteredCount = await collection.countDocuments(query);

    // Calculate pagination details
    const totalPages = Math.ceil(filteredCount / limit);
    const skip = (page - 1) * limit;

    // Fetch filtered students with pagination
    const students = await collection
      .find(query)
      .skip(skip)
      .limit(limit)
      .toArray();

    return NextResponse.json({
      students,
      filteredCount,
      totalPages,
      currentPage: page,
      totalCounts: formattedCounts, // Includes counts for all statuses
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
