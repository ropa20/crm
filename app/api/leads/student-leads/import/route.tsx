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

    // Validate mandatory fields and collect duplicate phone numbers
    const duplicates: string[] = [];
    const missingFieldsArray: string[] = [];
    const validStudents = [];

    for (const student of students) {
      const missingFields = REQUIRED_HEADERS.filter(
        (header) => !(header in student)
      );

      if (missingFields.length > 0) {
        missingFieldsArray.push(
          `Record with phoneNumber ${student.phoneNumber || "unknown"}: ${missingFields.join(", ")}`
        );
        continue;
      }

      if (!student.phoneNumber) {
        duplicates.push("Missing phoneNumber");
        continue;
      }

      // Check for duplicate phone numbers in the database
      const existingStudent = await collection.findOne({
        phoneNumber: student.phoneNumber,
      });

      if (existingStudent) {
        duplicates.push(student.phoneNumber);
      } else {
        validStudents.push(student); // Collect valid students for insertion
      }
    }

    // Return errors if duplicates or missing fields are found
    if (duplicates.length > 0 || missingFieldsArray.length > 0) {
      return NextResponse.json(
        {
          error: "Validation failed.",
          //@ts-ignore
          duplicates: [...new Set(duplicates)], // Remove duplicate entries
          missingFields: missingFieldsArray,
        },
        { status: 400 }
      );
    }

    // Insert valid students
    const result = await collection.insertMany(validStudents);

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

