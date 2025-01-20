import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";  // Adjust the import to your actual clientPromise location

// Handle GET requests to fetch unique "by" objects from the student-leads collection
export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");  // Replace with your database name

    // Fetch distinct "by" objects
    const uniqueByObjects = db.collection("student-leads").aggregate([
      { $match: { by: { $exists: true, $ne: null } } },
      { $group: { _id: "$by" } },
      { $project: { _id: 0, by: "$_id" } }
    ]);
    

    // Return the unique "by" objects as a JSON response
    return NextResponse.json(uniqueByObjects);
  } catch (error) {
    console.error("Error fetching unique 'by' objects:", error);
    return NextResponse.json({ message: "Error retrieving data" }, { status: 500 });
  }
}
