import { NextResponse } from "next/server";
import clientPromise from "../../../../lib/mongodb"; // Adjust the path if necessary

// Handle POST requests to import data into the student-database collection
export async function POST(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-database");

    const students = await request.json();

    // Basic validation to check if students data is an array and contains required fields
    if (!Array.isArray(students) || students.length === 0) {
      return NextResponse.json(
        { error: "Invalid data format. Expected an array of student records." },
        { status: 400 }
      );
    }

    // Validate each student object to ensure required fields are present
    // for (const student of students) {
    //   if (!student.name || !student.email || !student.phoneNumber) {
    //     return NextResponse.json(
    //       { error: "Each student must have a name, email, and phone number." },
    //       { status: 400 }
    //     );
    //   }
    // }

    // Insert multiple documents in bulk
    const result = await collection.insertMany(students);

    return NextResponse.json({
      message: "Data imported successfully",
      insertedCount: result.insertedCount,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
