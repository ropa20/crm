import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";

export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-database");

    const url = new URL(request.url);
    const status = url.searchParams.get("status"); // Status filter
    const searchTerm = url.searchParams.get("searchTerm"); // Search term
    const page = parseInt(url.searchParams.get("page") || "1", 10); // Default to page 1
    const limit = parseInt(url.searchParams.get("limit") || "10", 10); // Default to 10 items per page
    const skip = (page - 1) * limit;

    // Aggregation pipeline to group by status and count students
    const statusCounts = await collection.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]).toArray();

    // Count the total number of students with 'transferAt' field (TRANSFER logic)
    const transferCount = await collection.countDocuments({ transferAt: { $exists: true } });

    // Format the status counts
    const formattedStatusCounts = statusCounts.reduce((acc, item) => {
      acc[item._id || "UNKNOWN"] = item.count; // Handle cases where status might be null/undefined
      return acc;
    }, {});

    // If no query parameters are present, return only totals
    if (!status && !searchTerm) {
      return NextResponse.json(
        {
          statusCounts: formattedStatusCounts,
          transferCount,
        },
        { status: 200 }
      );
    }

    // Build query for fetching students when query parameters are present
    let query: any = {};

    if (status) {
      if (status === "TRANSFER") {
        query.transferAt = { $exists: true }; // Only fetch records with the 'transferAt' field
      } else {
        query.status = status;
      }
    }

    if (searchTerm) {
      query.$or = [
        { name: { $regex: searchTerm, $options: "i" } }, // Case-insensitive search for name
        { phoneNumber: { $regex: searchTerm, $options: "i" } }, // Case-insensitive search for phoneNumber
        { email: { $regex: searchTerm, $options: "i" } }, // Case-insensitive search for email
      ];
    }

    // Fetch students with pagination
    const students = await collection.find(query).skip(skip).limit(limit).toArray();
    const totalCount = await collection.countDocuments(query);

    return NextResponse.json(
      {
        students,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
        currentPage: page,
        statusCounts: formattedStatusCounts,
        transferCount,
      },
      { status: 200 }
    );
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
