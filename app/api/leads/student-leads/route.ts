import { NextResponse } from "next/server";
import clientPromise from "../../../lib/mongodb"; 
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
      status,
      course,
      remark,
      date,
      tenthPercent,
      twelfthPercent,
      ugPercent,
      pgPercent,
      country,
      gender,
      counsellorName,
      address,
      by,
      to,
      leadCategory,
      profilePic,
    } = await request.json();

    // Check if phoneNumber already exists
    const existingStudent = await collection.findOne({ phoneNumber });
    if (existingStudent) {
      return NextResponse.json(
        {
          error: `Duplicate phone number detected: ${phoneNumber}`,
        },
        { status: 400 }
      );
    }
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000; // 5 hours 30 minutes in milliseconds
    const createdAt = new Date(now.getTime() + istOffset);
    // Prepare the document to insert
    const newStudent = {
      name,
      email,
      phoneNumber,
      leadCategory,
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
      createdAt: createdAt,
      updatedAt: createdAt,
      by: by,
      to: to,
    };

    // Insert the new document
    const result = await collection.insertOne(newStudent);

    return NextResponse.json({
      message: "Student record created successfully",
      id: result.insertedId,
    });
  } catch (error: any) {
    console.error(error);

    // Handle unique index error
    if (error.code === 11000 && error.keyPattern.phoneNumber) {
      return NextResponse.json(
        {
          error: `Duplicate phone number detected: ${error.keyValue.phoneNumber}`,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-leads");

    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    const status = url.searchParams.get("status") || "ALL";
    const page = parseInt(url.searchParams.get("page") || "1");
    const searchTerm = url.searchParams.get("searchTerm");
    const employeeId = url.searchParams.get("employeeId");
    const assignId = url.searchParams.get("assignId");
    const category = url.searchParams.get("category");
    const date = url.searchParams.get("date");
    const startDate = url.searchParams.get("startDate"); // New: Start date filter
    const endDate = url.searchParams.get("endDate"); // New: End date filter
    const itemsPerPage = parseInt(url.searchParams.get("limit") || "10");
    const assigned = url.searchParams.get("assigned");

    if (id) {
      if (!ObjectId.isValid(id)) {
        return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });
      }
      const student = await collection.findOne({ _id: new ObjectId(id) });
      if (!student) {
        return NextResponse.json({ error: "No student found with that ID" }, { status: 404 });
      }
      return NextResponse.json(student);
    }

    const query: any = {};

    if (status === "TOTAL CALLS") {
      query.calledAt = { $exists: true };
    } else if (status !== "ALL") {
      query.status = status;
    }

    if (employeeId) {
      query["by.employeeId"] = employeeId;
    }

    if (assignId) {
      query["to.id"] = assignId;
    }

    if (category) {
      query.leadCategory = category;
    }

    if (searchTerm) {
      const searchString = searchTerm.toString();

      query.$or = [
        { name: { $regex: searchString, $options: "i" } },
        { email: { $regex: searchString, $options: "i" } },
        { "by.employeeName": { $regex: searchString, $options: "i" } },
        { "to.name": { $regex: searchString, $options: "i" } },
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

    // **Filter by a single date (createdAt)**
    if (date) {
      // Convert the date to a string in 'YYYY-MM-DD' format
      const formattedDate = new Date(date).toISOString().split("T")[0]; // 'YYYY-MM-DD'
      
      // Use a regex to check if createdAt contains the formatted date
      query.createdAt = { $regex: formattedDate };  // Match the formatted date part in createdAt
    }
           

    if (assigned) {
      if (assigned === "ASSIGNED") {
        query.to = { $exists: true };
      } else if (assigned === "UNASSIGNED") {
        query.to = { $exists: false };
      }
    }

    let allStudents = await collection.find(query).toArray();
    allStudents.reverse();

    let paginatedStudents = allStudents.slice((page - 1) * itemsPerPage, page * itemsPerPage);
    // paginatedStudents.reverse();

    if (paginatedStudents.length === 0) {
      return NextResponse.json([], { status: 200 });
    }

    const totalCount = allStudents.length;

    const statusAggregation = await collection
      .aggregate([
        { $match: query },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ])
      .toArray();

    const statusTotals: { [key: string]: number } = {};
    statusAggregation.forEach((statusItem: any) => {
      statusTotals[statusItem._id] = statusItem.count;
    });

    const totalCallsQuery = { ...query, calledAt: { $exists: true } };
    const totalCallsCount = await collection.countDocuments(totalCallsQuery);
    statusTotals["TOTAL CALLS"] = totalCallsCount;

    return NextResponse.json({
      students: paginatedStudents,
      totalCount,
      totalStatusCount: statusTotals,
      page,
      totalPages: Math.ceil(totalCount / itemsPerPage),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

//individual PUT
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
      leadCategory,
      to,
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
      leadCategory: string;
      to: any;
    }> = {};

    if (name) updates.name = name;
    if (email) updates.email = email;
    if (phoneNumber) updates.phoneNumber = phoneNumber;
    if (calledAt) updates.calledAt = calledAt;
    if (status) updates.status = status;
    if (course) updates.course = course;
    if (remark) updates.remark = remark;
    if (statusUpdatedAt) updates.statusUpdatedAt = statusUpdatedAt;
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
    if (leadCategory) updates.leadCategory = leadCategory;
    if (to) updates.to = to;

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No fields to update" },
        { status: 400 }
      );
    }

    // Check for duplicate phoneNumber
    if (phoneNumber) {
      const duplicate = await collection.findOne({
        phoneNumber,
        _id: { $ne: new ObjectId(id) }, // Exclude the current document
      });

      if (duplicate) {
        return NextResponse.json(
          { error: `Duplicate phone number detected: ${phoneNumber}` },
          { status: 400 }
        );
      }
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

    // Extract query param for single deletion
    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    // Extract body for multiple deletions
    const { ids } = await request.json().catch(() => ({}));

    if (!id && (!ids || !Array.isArray(ids) || ids.length === 0)) {
      return NextResponse.json({ error: "Invalid or missing ID(s)" }, { status: 400 });
    }

    let result;

    if (id) {
      // Single deletion
      if (!ObjectId.isValid(id)) {
        return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });
      }
      result = await collection.deleteOne({ _id: new ObjectId(id) });
    } else {
      // Multiple deletion
      const objectIds = ids.map((item: string) => (ObjectId.isValid(item) ? new ObjectId(item) : null)).filter(Boolean);
      result = await collection.deleteMany({ _id: { $in: objectIds } });
    }

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "No matching records found" }, { status: 404 });
    }

    return NextResponse.json({
      message: `${result.deletedCount} student record(s) deleted successfully`,
    });

  } catch (e) {
    console.error("Error deleting student records:", e);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
