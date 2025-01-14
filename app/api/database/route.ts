import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";

// Handle GET requests to fetch all database or a specific database by ID
export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("database");

    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    const employeeId = url.searchParams.get("employeeId");

    // Fetch by document ID
    if (id) {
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

      return NextResponse.json(student, { status: 200 });
    }

    // Fetch by employeeId
    if (employeeId) {
      const students = await collection
        .find({ "employee.id": employeeId })
        .toArray();

        if (students.length === 0) {
          return NextResponse.json([], { status: 200 });
        }        
      return NextResponse.json(students, { status: 200 });
    }

    // Fetch all documents
    const students = await collection.find({}).toArray();
    return NextResponse.json(students, { status: 200 });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// Handle POST requests to CREATE a new database
export async function POST(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("database");

    const { name } = await request.json();

    if (!name) {
      return NextResponse.json({ error: "Name is required." }, { status: 400 });
    }

    const now = new Date();
    const createdAt = new Date(
      now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
    ); // Use native JS for timezone handling
    const result = await collection.insertOne({
      name,
      createdAt,
    });

    return NextResponse.json(
      {
        message: "Database saved successfully",
        result,
      },
      { status: 201 }
    );
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// Handle DELETE requests to delete a database record by ID
export async function DELETE(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const databaseCollection = db.collection("database");
    const studentCollection = db.collection("student-database");

    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    // Validate the ID
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid or missing ID" },
        { status: 400 }
      );
    }

    // Find the database document to get its databaseId
    const databaseDoc = await databaseCollection.findOne({
      _id: new ObjectId(id),
    });

    if (!databaseDoc) {
      return NextResponse.json(
        { error: "No document found with that ID" },
        { status: 404 }
      );
    }

    const databaseId = databaseDoc.databaseId;

    // Delete the database document
    const deleteDatabaseResult = await databaseCollection.deleteOne({
      _id: new ObjectId(id),
    });

    if (deleteDatabaseResult.deletedCount === 0) {
      return NextResponse.json(
        { error: "Failed to delete the database document" },
        { status: 500 }
      );
    }

    // Delete related student records
    const deleteStudentsResult = await studentCollection.deleteMany({
      databaseId,
    });

    return NextResponse.json(
      {
        message: "Database and associated student records deleted successfully",
        deletedStudents: deleteStudentsResult.deletedCount,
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

// PUT API
export async function PUT(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const databaseCollection = db.collection("database");
    const studentCollection = db.collection("student-database");

    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      console.error("Invalid or missing ID");
      return NextResponse.json(
        { error: "Invalid or missing ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    console.log("Original Request Body:", body);

    if (!body || Object.keys(body).length === 0) {
      console.error("No update data provided");
      return NextResponse.json(
        { error: "No update data provided" },
        { status: 400 }
      );
    }

    // Extract and sanitize data
    const { _id, employee, ...updateData } = body;

    // Update the `database` collection
    const databaseUpdateResult = await databaseCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    console.log("Database Update Result:", databaseUpdateResult);

    // If the `employee` object exists, insert it into the `student-database` collection
    if (employee) {
      const studentUpdateResult = await studentCollection.updateMany(
        { databaseId: new ObjectId(id) },
        { $set: { employee } }
      );

      console.log("Student Database Update Result:", studentUpdateResult);
    }

    return NextResponse.json(
      { message: "Document updated successfully" },
      { status: 200 }
    );
  } catch (e) {
    console.error("Error occurred during PUT operation:", e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}



