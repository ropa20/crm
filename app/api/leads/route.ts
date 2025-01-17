import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";  // Adjust the import to your actual clientPromise location

// Handle GET requests to fetch unique "by" objects from the student-leads collection
export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");  // Replace with your database name
    const collection = db.collection("student-leads");  // Replace with your collection name

    // Fetch distinct "by" objects
    const uniqueByObjects = await collection.aggregate([
      { $match: { by: { $exists: true, $ne: null } } },  // Only include documents where "by" exists and is not null
      { $group: { _id: "$by" } },  // Group by the "by" field to get unique objects
      { $project: { _id: 0, by: "$_id" } }  // Project the results to only include the "by" field
    ]).toArray();

    // Return the unique "by" objects as a JSON response
    return NextResponse.json(uniqueByObjects);
  } catch (error) {
    console.error("Error fetching unique 'by' objects:", error);
    return NextResponse.json({ message: "Error retrieving data" }, { status: 500 });
  }
}
