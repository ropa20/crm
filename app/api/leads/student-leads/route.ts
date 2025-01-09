import { NextResponse } from "next/server";
import clientPromise from "../../../lib/mongodb"; // Adjust the path if necessary
import { ObjectId } from "mongodb";

export async function POST(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-leads");

    const {
      name,
      email,
      phoneNumber,
      leadsId,
      status,
      course,
      remark,
      transferTo,
      transferFrom,
      transferAt,
      date,
      tenthPercent,
      twelfthPercent,
      ugPercent,
      pgPercent,
      country,
      gender,
      counsellorName,
      address,
      profilePic,
    } = await request.json();

    // Validate required fields
    // if (!name || !phoneNumber || !email) {
    //   return NextResponse.json(
    //     { error: "Name, phone number, and email are required" },
    //     { status: 400 }
    //   );
    // }

    // Prepare the document to insert
    const newStudent = {
      name,
      email,
      phoneNumber,
      leadsId,
      date: date || null,
      tenthPercent: tenthPercent || null,
      twelfthPercent: twelfthPercent || null,
      ugPercent: ugPercent || null,
      pgPercent: pgPercent || null,
      course: course || null,
      status: status || null,
      country: country || null,
      gender: gender || null,
      counsellorName: counsellorName || null,
      address: address || null,
      remark: remark || null,
      profilePic: profilePic || null,
      createdAt: new Date(),
      updatedAt: new Date(),
      transferTo: transferTo || null,
      transferFrom: transferFrom || null,
      transferAt: transferAt || null 
    };

    // Insert the new document
    const result = await collection.insertOne(newStudent);

    return NextResponse.json({
      message: "Student record created successfully",
      id: result.insertedId,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// Handle GET requests to fetch all students or a specific student by ID
export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-leads");

    const url = new URL(request.url);
    const id = url.searchParams.get("id"); // Get 'id' from query parameters
    const leadsId = url.searchParams.get("leadsId");
    const status = url.searchParams.get("status") || "ALL"; // Default to "ALL" if no status is provided
    const page = parseInt(url.searchParams.get("page") || "1");
    const searchTerm = url.searchParams.get("searchTerm"); // Single search term
    const employeeId = url.searchParams.get("employeeId"); // Get 'employeeId' from query parameters
    const itemsPerPage = 10; // Set number of items per page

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

    // Build the query based on the provided filters (leadsId, status, searchTerm, employeeId)
    const query: any = {};

    if (leadsId) {
      query.leadsId = leadsId;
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
      console.log("Query with search:", query); // Log the query to check if it's being built correctly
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

export async function PUT(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-leads");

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
      calledAt,
      course,
      remark,
      transferTo,
      transferFrom,
      transferAt,
      date,
      tenthPercent,
      twelfthPercent,
      ugPercent,
      pgPercent,
      country,
      gender,
      counsellorName,
      address,
      profilePic,
    } = await request.json();

    // Create updates object
    const updates: Partial<{
      name: string;
      email: string;
      phoneNumber: string;
      calledAt: string;
      status: string;
      course: string;
      remark: string;
      statusUpdatedAt: string;
      transferTo: any;
      transferFrom: any;
      transferAt: any;
      date: string;
      tenthPercent: string;
      twelfthPercent: string;
      ugPercent: string;
      pgPercent: string;
      country: string;
      gender: string;
      counsellorName: string;
      address: string;
      profilePic: string;
    }> = {};

    if (name) updates.name = name;
    if (email) updates.email = email;
    if (phoneNumber) updates.phoneNumber = phoneNumber;
    if (calledAt) updates.calledAt = calledAt;
    if (status) updates.status = status;
    if (course) updates.course = course;
    if (remark) updates.remark = remark;
    if (statusUpdatedAt) updates.statusUpdatedAt = statusUpdatedAt;
    if (transferTo) updates.transferTo = transferTo;
    if (transferFrom) updates.transferFrom = transferFrom;
    if (transferAt) updates.transferAt = transferAt;
    if (date) updates.date = date;
    if (tenthPercent) updates.tenthPercent = tenthPercent;
    if (twelfthPercent) updates.twelfthPercent = twelfthPercent;
    if (ugPercent) updates.ugPercent = ugPercent;
    if (pgPercent) updates.pgPercent = pgPercent;
    if (country) updates.country = country;
    if (gender) updates.gender = gender;
    if (counsellorName) updates.counsellorName = counsellorName;
    if (address) updates.address = address;
    if (profilePic) updates.profilePic = profilePic;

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
    const collection = db.collection("student-leads");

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
