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
    const searchTerm = url.searchParams.get("searchTerm"); // Single search term
    const employeeId = url.searchParams.get("employeeId"); // Get 'employeeId' from query parameters
    const itemsPerPageDefault = 10; // Default number of items per page
    const assigned = url.searchParams.get("assigned"); // (Not used here, but could be implemented similarly)
    const sortParam = url.searchParams.get("sort"); // "ascending" or "descending"

    // If 'id' is provided, fetch a single student by ID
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
          { error: "No student found with that ID" },
          { status: 404 }
        );
      }
      return NextResponse.json(student, { status: 200 });
    }

    // Build the query based on the provided filters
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
      const searchString = searchTerm.toString();
      query.$or = [
        { name: { $regex: searchString, $options: "i" } },
        { email: { $regex: searchString, $options: "i" } },
        {
          $expr: {
            $regexMatch: {
              input: { $toString: "$phoneNumber" },
              regex: searchString,
              options: "i",
            },
          },
        },
      ];
    }

    const sortQuery: any = {};
    if (sortParam && sortParam.toLowerCase() === "descending") {
      sortQuery._id = -1;
    } else if (sortParam && sortParam.toLowerCase() === "ascending") {
      sortQuery._id = 1;
    }
    // Determine if pagination parameters are provided
    const hasPagination =
      url.searchParams.has("page") && url.searchParams.has("limit");

    let students;
    let totalCount;
    let currentPage = 1;
    let totalPages = 1;

    if (hasPagination) {
      // Parse pagination parameters
      const page = parseInt(url.searchParams.get("page") || "1", 10);
      const limit = parseInt(
        url.searchParams.get("limit") || `${itemsPerPageDefault}`,
        10
      );

      // Validate page and limit
      if (isNaN(page) || page < 1 || isNaN(limit) || limit < 1) {
        return NextResponse.json(
          { error: "Invalid page or limit parameter" },
          { status: 400 }
        );
      }

      // Calculate skip value and fetch paginated documents
      const skip = (page - 1) * limit;
      students = await collection.find(query).sort(sortQuery).skip(skip).limit(limit).toArray();
      totalCount = await collection.countDocuments(query);
      currentPage = page;
      totalPages = Math.ceil(totalCount / limit);
    } else {
      // No pagination parameters provided; fetch all matching documents
      students = await collection.find(query).toArray();
      totalCount = students.length;
    }

    // If no students found, return an empty array
    if (students.length === 0) {
      return NextResponse.json([], { status: 200 });
    }

    // Create a separate query for aggregation that ignores status filters
    const queryForAggregation = { ...query };
    delete queryForAggregation.status;
    delete queryForAggregation.calledAt;
    delete queryForAggregation.transferAt;

    // Aggregation to get the total count per status using the modified query
    const statusAggregation = await collection.aggregate([
      { $match: queryForAggregation },
      {
        $group: {
          _id: "$status", // Group by status field
          count: { $sum: 1 }, // Count the number of students per status
        },
      },
    ]).toArray();

    // Then, run a separate query to count documents where "calledAt" exists:
    const totalCallsCount = await collection.countDocuments({
      ...queryForAggregation,
      calledAt: { $exists: true },
    });
    
    // Prepare the status totals in a convenient format
    const statusTotals: { [key: string]: number } = {};
    statusAggregation.forEach((statusItem: any) => {
      statusTotals[statusItem._id] = statusItem.count;
    });
    
    // Add the TOTAL CALLS entry to the object
    statusTotals["TOTAL CALLS"] = totalCallsCount;
    
    return NextResponse.json(
      {
        students,
        totalCount,
        totalStatusCount: statusTotals, // Global status totals (ignoring status filters)
        page: currentPage,
        totalPages,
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
      calledAt: any;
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

export async function POST(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-database");

    // Parse incoming JSON payload
    const { databaseIds, status, searchTerm, page = 1, limit = 10 } = await request.json();

    // Check for required fields in payload
    if (!databaseIds || !status) {
      return NextResponse.json(
        { error: "Missing required parameters: databaseIds or status" },
        { status: 400 }
      );
    }

    // Build query based on incoming data
    const query: any = { databaseId: { $in: databaseIds } };

    // Optionally filter by status if provided
    if (status && status !== "ALL") {
      query.status = status;
    }

    // If searchTerm is provided, search across name, phoneNumber, and email
    if (searchTerm) {
      query.$or = [
        { name: { $regex: searchTerm, $options: "i" } }, // Case-insensitive search for name
        {
          $expr: {
            $regexMatch: {
              input: { $toString: "$phoneNumber" }, // Convert phoneNumber to a string
              regex: searchTerm,
              options: "i", // Case-insensitive
            },
          },
        },
      ];
    }  

    // Log the query for debugging purposes
    console.log("Database query:", query);

    // Fetch all matching students from the database
    const allStudents = await collection.find(query).toArray();

    // Reverse the entire array of students
    const reversedStudents = allStudents.reverse();

    // Calculate the skip value based on the current page and limit
    const skip = (page - 1) * limit;
    const paginatedStudents = reversedStudents.slice(skip, skip + limit);

    // Reverse the individual page items
    const finalStudents = paginatedStudents.reverse();

    // Get the total count of students matching the query (without pagination)
    const totalCount = allStudents.length;

    // Log the number of students found
    console.log("Students found:", finalStudents.length);

    // Return the response with the students and pagination details
    return NextResponse.json({
      students: finalStudents,
      totalCount,
      totalPages: Math.ceil(totalCount / limit), // Calculate total number of pages
      currentPage: page, // Include the current page
    });

  } catch (e) {
    console.error("Error in POST /api/database/student-database:", e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

