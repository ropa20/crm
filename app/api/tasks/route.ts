import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";

// Handle GET requests to fetch all task or a specific task by ID
// Handle GET requests to fetch all tasks or a specific task by ID
export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("tasks");

    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    const employeeId = url.searchParams.get("employeeId");
    const status = url.searchParams.get("status");
    const search = url.searchParams.get("search");
    const page = parseInt(url.searchParams.get("page") || "1", 10);
    const limit = parseInt(url.searchParams.get("limit") || "10", 10);

    // Fetch by document ID
    if (id) {
      if (!ObjectId.isValid(id)) {
        return NextResponse.json(
          { error: "Invalid ID format" },
          { status: 400 }
        );
      }

      const task = await collection.findOne({ _id: new ObjectId(id) });

      if (!task) {
        return NextResponse.json(
          { error: "No document found with that ID" },
          { status: 404 }
        );
      }

      return NextResponse.json(task, { status: 200 });
    }

    // Build query object dynamically
    const query: any = {};
    if (employeeId) {
      query["employee.id"] = employeeId;
    }
    if (status) {
      query.status = status;
    }

    // Add search functionality
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { "employee.name": { $regex: search, $options: "i" } },
        { "employee.email": { $regex: search, $options: "i" } },
        { "by.employeeName": { $regex: search, $options: "i" } },
        { "by.employeeEmail": { $regex: search, $options: "i" } },
      ];
    }

    // Get total count based on the query (filtered by search or employeeId)
    const totalCount = await collection.countDocuments(query);

    // Calculate total pages based on filtered totalCount
    const totalPages = Math.ceil(totalCount / limit);

    // Pagination logic: calculate documents to skip
    const skip = (page - 1) * limit;

    // Fetch paginated tasks based on query
    const tasks = await collection
      .find(query)
      .sort({ _id: -1 }) // Sort by _id in descending order
      .skip(skip)
      .limit(limit)
      .toArray();

    // Reverse the order for pagination to show the most recent first
    tasks.reverse();

    return NextResponse.json(
      {
        tasks, // Paginated tasks for the current page
        totalCount, // Total tasks matching the query (independent of pagination)
        totalPages, // Total pages based on filtered totalCount and limit
        currentPage: page, // Current page number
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

// Handle POST requests to CREATE a new task
export async function POST(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("tasks");

    const { name, desc, priority, status, by } = await request.json();

    if (!name) {
      return NextResponse.json({ error: "Name is required." }, { status: 400 });
    }

    const now = new Date();
    const createdAt = new Date(Date.now() + 5.5 * 60 * 60 * 1000); // Convert to IST

    const result = await collection.insertOne({
      name,
      desc,
      priority,
      status,
      createdAt,
      by
    });

    return NextResponse.json(
      {
        message: "Task saved successfully",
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

// Handle DELETE requests to delete a task record by ID
export async function DELETE(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  const client = await clientPromise;
  const db = client.db("mydatabase");
  const collection = db.collection("tasks");

  if (!id || !ObjectId.isValid(id)) {
    return NextResponse.json(
      { error: "Invalid or missing ID" },
      { status: 400 }
    );
  }

  try {
    const result = await collection.deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: "No task found with that ID" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "task deleted successfully" });
  } catch (error) {
    console.error("Failed to delete task:", error);
    return NextResponse.json(
      { error: "Failed to delete task" },
      { status: 500 }
    );
  }
}
//PUT API
export async function PUT(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("tasks");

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

    // Remove _id from the payload to avoid immutable field error
    const { _id, ...updateData } = body;
    console.log("Sanitized Update Data:", updateData);

    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    console.log("Update Result:", result);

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
