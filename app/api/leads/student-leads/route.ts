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
      createdAt: new Date(),
      updatedAt: new Date(),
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

// Handle GET requests to fetch all students or a specific student by ID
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
    const date = url.searchParams.get("date"); // New: Get date filter
    const itemsPerPage = parseInt(url.searchParams.get("limit") || "10");
    const assigned = url.searchParams.get("assigned");

    // If 'id' is provided, fetch a single student by ID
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

    // Build the query based on the provided filters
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
      query.$or = [
        { name: { $regex: searchTerm, $options: "i" } },
        { phoneNumber: { $regex: searchTerm, $options: "i" } },
        { email: { $regex: searchTerm, $options: "i" } },
      ];
    }

    // **Filter by Date (createdAt)**
    // Filter by date if provided (assuming createdAt is stored as a string)
    if (date) {
      const startOfDay = new Date(`${date}T00:00:00.000Z`);
      const endOfDay = new Date(`${date}T23:59:59.999Z`);
      query.$expr = {
        $and: [
          { $gte: [{ $dateFromString: { dateString: "$createdAt" } }, startOfDay] },
          { $lte: [{ $dateFromString: { dateString: "$createdAt" } }, endOfDay] },
        ],
      };
    }
    
    // **Filter by Assigned/Unassigned**
    // If "assigned" is provided, filter documents based on the existence of the "to" key.
    if (assigned) {
      if (assigned === "ASSIGNED") {
        query.to = { $exists: true };
      } else if (assigned === "UNASSIGNED") {
        query.to = { $exists: false };
      }
    }

    // Fetch all students matching the query and reverse the results
    const allStudents = await collection.find(query).toArray();

    // Apply pagination and limit on the reversed results
    const paginatedStudents = allStudents.slice((page - 1) * itemsPerPage, page * itemsPerPage);

    if (paginatedStudents.length === 0) {
      return NextResponse.json([], { status: 200 });
    }

    // Calculate total count of students
    const totalCount = allStudents.length;

    // Aggregation to get the total count per status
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

    // Add TOTAL CALLS to the totalStatusCount with filters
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
