import { NextResponse } from "next/server";
import clientPromise from "../../../../lib/mongodb";

// Required headers for excel
const REQUIRED_HEADERS = ["name", "email", "state", "to"];

export async function POST(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-database-backup");

    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Missing 'id' parameter." },
        { status: 400 },
      );
    }

    const students = await request.json();

    if (!Array.isArray(students) || students.length === 0) {
      return NextResponse.json(
        { error: "Invalid data format. Expected an array of student records." },
        { status: 400 },
      );
    }

    // Check required headers
    const missingHeaders = REQUIRED_HEADERS.filter(
      (header) => !(header in students[0]),
    );

    if (missingHeaders.length > 0) {
      return NextResponse.json(
        { error: `Missing required headers: ${missingHeaders.join(", ")}` },
        { status: 400 },
      );
    }

    const updatedStudents = students.map((student) => {
      const numbers = [
        student.phoneNumber1,
        student.phoneNumber2,
        student.phoneNumber3,
        student.phoneNumber, // backward compatibility
      ]
        .filter(Boolean)
        .map((n: any) => n.toString().trim());

      // remove duplicates
      const uniqueNumbers = [...new Set(numbers)];

      const phoneNumbers = uniqueNumbers.map((num, index) => ({
        number: num,
        label:
          index === 0 ? "primary" : index === 1 ? "secondary" : "alternate",
      }));

      return {
        ...student,

        // new structure
        phoneNumbers,

        // optional: keep primary number for compatibility
        phoneNumber: phoneNumbers[0]?.number || null,

        databaseId: id,
      };
    });

    const result = await collection.insertMany(updatedStudents);

    return NextResponse.json({
      message: "Data imported successfully",
      insertedCount: result.insertedCount,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
