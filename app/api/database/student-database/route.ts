import { NextResponse } from "next/server";
import clientPromise from "../../../lib/mongodb"; // Adjust the path if necessary
import { ObjectId } from "mongodb";

// Handle GET requests to fetch all students or a specific student by ID
export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-database");

    const url = new URL(request.url);
    const id = url.searchParams.get("id"); // Get 'id' from query parameters
    const databaseId = url.searchParams.get("databaseId");
    const status = url.searchParams.get("status") || "ALL"; // Default to "ALL" if no status is provided
    const page = parseInt(url.searchParams.get("page") || "1");
    const searchTerm = url.searchParams.get("searchTerm"); // Single search term
    const employeeId = url.searchParams.get("employeeId"); // Get 'employeeId' from query parameters
    const itemsPerPage = 10; // Set number of items per page
    const period = url.searchParams.get("period"); // 'WEEKLY' or 'MONTHLY'
    // If 'id' is provided, fetch a single student by ID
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
          { error: "No student found with that ID" },
          { status: 404 }
        );
      }

      return NextResponse.json(student);
    }

    // Calculate the date range for WEEKLY or MONTHLY period
    let startDate: Date | null = null;
    let endDate: Date | null = new Date(); // Current date is the end date by default

    if (period === "WEEKLY") {
      // Calculate the start and end dates for the current week (Sunday to Saturday)
      const today = new Date();
      const firstDayOfWeek = today.getDate() - today.getDay(); // Sunday as the first day of the week
      const lastDayOfWeek = firstDayOfWeek + 6; // Saturday as the last day of the week

      startDate = new Date(today.setDate(firstDayOfWeek));
      endDate = new Date(today.setDate(lastDayOfWeek));
    } else if (period === "MONTHLY") {
      // Calculate the start and end dates for the current month
      const today = new Date();
      startDate = new Date(today.getFullYear(), today.getMonth(), 1); // First day of the month
      endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0); // Last day of the month
    }

    const query: any = {};

    if (databaseId) {
      query.databaseId = databaseId;
    }

    // Handle the "TOTAL CALLS" status case
    if (status === "TOTAL CALLS") {
      query.calledAt = { $exists: true }; // Only students with a `calledAt` field
    } else if (status !== "ALL") {
      if (status === "TRANSFER") {
        query.transferAt = { $exists: true }; // Only fetch records with the 'transferAt' field
      } else {
        query.status = status;
      }
    }

    // Filter by employeeId if provided
    if (employeeId) {
      query["transferTo.id"] = employeeId; // Match employeeId inside the employee object
    }

    // If a search term is provided, search across name, phoneNumber, and email
    if (searchTerm) {
      query.$or = [
        { name: { $regex: searchTerm, $options: "i" } }, // Case-insensitive search for name
        { phoneNumber: { $regex: searchTerm, $options: "i" } }, // Case-insensitive search for phoneNumber
        { email: { $regex: searchTerm, $options: "i" } }, // Case-insensitive search for email
      ];
    }

    // If a period is specified (WEEKLY/MONTHLY), add the date range filter to the query
    if (startDate && endDate) {
      query.statusUpdatedAt = {
        $gte: startDate,  // Greater than or equal to the start date
        $lt: endDate,     // Less than the end date
      };
    }

    // Calculate the skip and limit for pagination
    const skip = (page - 1) * itemsPerPage;
    const limit = itemsPerPage;

    // Fetch students by the query with pagination
    const students = await collection.find(query).skip(skip).limit(limit).toArray();

    // Check if students are found
    if (students.length === 0) {
      return NextResponse.json([], { status: 200 });
    }

    // Calculate total count of students
    const totalCount = await collection.countDocuments(query);

    // Aggregation to get the total count per status
    const statusAggregation = await collection.aggregate([
      { $match: query }, // Apply the same query filters
      { $group: {
          _id: "$status", // Group by status field
          count: { $sum: 1 } // Count the number of students per status
        }
      }
    ]).toArray();

    // Prepare the status totals in a convenient format
    const statusTotals: { [key: string]: number } = {};
    statusAggregation.forEach((statusItem: any) => {
      statusTotals[statusItem._id] = statusItem.count;
    });

    return NextResponse.json({
      students,
      totalCount,
      totalStatusCount: statusTotals, // Add the status totals to the response
      page,
      totalPages: Math.ceil(totalCount / itemsPerPage),
    });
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
      calledAt,
      course,
      remark,
      transferTo,
      transferFrom,
      transferAt
    } = await request.json();

    // Create updates object
    const updates: Partial<{
      name: string;
      email: string;
      phoneNumber: string;
      state: string;
      calledAt: string;
      status: string;
      course: string;
      remark: string;
      statusUpdatedAt: string;
      transferTo: any;
      transferFrom: any;
      transferAt: any;
    }> = {};
    if (name) updates.name = name;
    if (email) updates.email = email;
    if (phoneNumber) updates.phoneNumber = phoneNumber;
    if (state) updates.state = state;
    if (calledAt) updates.calledAt = calledAt;
    if (status) updates.status = status;
    if (course) updates.course = course;
    if (remark) updates.remark = remark;
    if (statusUpdatedAt) updates.statusUpdatedAt = statusUpdatedAt;
    if (transferTo) updates.transferTo = transferTo;
    if (transferFrom) updates.transferFrom = transferFrom;
    if (transferAt) updates.transferAt = transferAt;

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
