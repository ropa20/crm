import { NextResponse } from "next/server";
import clientPromise from "../../../lib/mongodb"; // Adjust the path if necessary
import { ObjectId } from "mongodb";

// Handle GET requests to fetch all students or a specific student by ID
export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-database");

    // Extract the query parameters from the request URL
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    const databaseId = url.searchParams.get("databaseId");
    const status = url.searchParams.get("status");

    // Fetch a single student by ID if provided
    if (id) {
      // Validate the ID format
      if (!ObjectId.isValid(id)) {
        return NextResponse.json(
          { error: "Invalid ID format" },
          { status: 400 }
        );
      }

      const student = await collection.findOne({ _id: new ObjectId(id) });

      if (!student) {
        return NextResponse.json(
          { error: "No document found with that ID" },
          { status: 404 }
        );
      }

      return NextResponse.json(student);
    }
    // Fetch all students by databaseId if provided
    else if (databaseId) {
      // Assuming "databaseId" is a field in the collection
      const students = await collection.find({ databaseId }).toArray();

      if (students.length === 0) {
        return NextResponse.json(
          { error: "No students found with that databaseId" },
          { status: 404 }
        );
      }

      return NextResponse.json(students);
    }
    // Fetch students by status if provided
    else if (status) {
      // Assuming "status" is a field in the collection
      const students = await collection.find({ status }).toArray();

      if (students.length === 0) {
        return NextResponse.json(
          { error: "No students found with that status" },
          { status: 404 }
        );
      }

      return NextResponse.json(students);
    }
    // Fetch all students when no query parameters are provided
    else {
      const students = await collection.find({}).toArray();
      return NextResponse.json(students);
    }
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// Handle PUT requests to UPDATE an existing student record
export async function PUT(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-database");

    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid or missing ID" },
        { status: 400 }
      );
    }

    const {
      name,
      email,
      phoneNumber,
      status,
      statusUpdatedAt,
      state,
      date,
      time,
      course,
      remark,
    } = await request.json();

    // Create updates object
    const updates: Partial<{
      name: string;
      email: string;
      phoneNumber: string;
      state: string;
      date: string;
      time: string;
      status: string;
      course: string;
      remark: string;
      statusUpdatedAt: string;
    }> = {};
    if (name) updates.name = name;
    if (email) updates.email = email;
    if (phoneNumber) updates.phoneNumber = phoneNumber;
    if (state) updates.state = state;
    if (date) updates.date = date;
    if (time) updates.time = time;
    if (status) updates.status = status;
    if (course) updates.course = course;
    if (remark) updates.remark = remark;
    if (statusUpdatedAt) updates.statusUpdatedAt = statusUpdatedAt;
    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No fields to update" },
        { status: 400 }
      );
    }

    // Perform the update
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updates }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { error: "No document found with that ID" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Student record updated successfully",
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// Handle DELETE requests to delete a student record by ID
export async function DELETE(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-database");

    // Extract the student ID from the request URL
    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid or missing ID" },
        { status: 400 }
      );
    }

    // Perform the deletion
    const result = await collection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: "No document found with that ID" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Student record deleted successfully",
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
