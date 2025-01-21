import { NextResponse } from "next/server";
import clientPromise from "../../../../lib/mongodb"; // Adjust the path if necessary

// Define the required headers for the student data
const REQUIRED_HEADERS = [
  "name",
  "email",
  "phoneNumber",
  "address",
  "counsellorName",
  "country",
  "date",
  "gender",
  "pgPercent",
  "profilePic",
  "tenthPercent",
  "twelfthPercent",
  "ugPercent",
];

// Ensure a unique index on phoneNumber when the database initializes
async function ensureUniqueIndex() {
  const client = await clientPromise;
  const db = client.db("mydatabase");
  const collection = db.collection("student-leads");

  await collection.createIndex({ phoneNumber: 1 }, { unique: true });
}

// Handle POST requests to import data into the student-leads collection
export async function POST(request: Request) {
  try {
    await ensureUniqueIndex();

    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-leads");

    const students = await request.json();

    // Basic validation to check if students data is an array
    if (!Array.isArray(students) || students.length === 0) {
      return NextResponse.json(
        { error: "Invalid data format. Expected an array of student records." },
        { status: 400 }
      );
    }

    // Iterate through the students array and validate mandatory fields
    for (const student of students) {
      const missingFields = REQUIRED_HEADERS.filter(
        (header) => !(header in student)
      );
      if (missingFields.length > 0) {
        return NextResponse.json(
          {
            error: `Missing required fields in record: ${missingFields.join(", ")}`,
          },
          { status: 400 }
        );
      }

      if (!student.phoneNumber) {
        return NextResponse.json(
          { error: "phoneNumber is required for each student record." },
          { status: 400 }
        );
      }

      // Check for duplicate phone numbers in the database
      const existingStudent = await collection.findOne({
        phoneNumber: student.phoneNumber,
      });

      if (existingStudent) {
        return NextResponse.json(
          {
            error: `Duplicate phone number found: ${student.phoneNumber}`,
          },
          { status: 400 }
        );
      }
    }

    // Insert multiple documents in bulk
    const result = await collection.insertMany(students);

    return NextResponse.json({
      message: "Data imported successfully",
      insertedCount: result.insertedCount,
    });
  } catch (e: any) {
    console.error(e);

    if (e.code === 11000) {
      return NextResponse.json(
        { error: "Duplicate phone number detected." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
