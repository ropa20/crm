import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb"; // Adjust the path if necessary
import { ObjectId } from "mongodb";

// Handle POST requests to CREATE a new contact
export async function POST(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("contacts");

    const { name, email, phoneNumber, action } = await request.json();

    // Basic validation
    if (!name || !email || !phoneNumber) {
      return NextResponse.json(
        { error: "Name, email, and phone number are required." },
        { status: 400 }
      );
    }
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000; // IST offset in milliseconds (5 hours 30 minutes)
    const createdAt = new Date(now.getTime() + istOffset);
    const result = await collection.insertOne({
      name,
      email,
      phoneNumber,
      type: "general", // Default value
      action,
      createdAt,
    });

    return NextResponse.json({
      message: "Contact saved successfully",
      result,
    });
  } catch (e) {
    console.error(e);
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
    const collection = db.collection("contacts");

    // Extract parameters from the request URL
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    const status = url.searchParams.get("status");
    const flag = url.searchParams.get("flag"); // Add flag filter
    const page = parseInt(url.searchParams.get("page") || "1", 10); // Default page is 1
    const date = url.searchParams.get("date"); // Specific date for createdAt filter
    const limit = 10; // Number of documents per page

    // Construct the base query object
    const query: any = {};

    // Add filters based on query parameters
    if (id) {
      if (!ObjectId.isValid(id)) {
        return NextResponse.json(
          { error: "Invalid ID format" },
          { status: 400 }
        );
      }

      const contact = await collection.findOne({ _id: new ObjectId(id) });
      if (!contact) {
        return NextResponse.json(
          { error: "No document found with that ID" },
          { status: 404 }
        );
      }

      return NextResponse.json(contact);
    }

    // Apply flag filter if provided
    if (flag) {
      query.flag = flag;
    }

    if (status) {
      query.status = status;
    }

    if (date) {
      const parsedDate = new Date(date);
      if (isNaN(parsedDate.getTime())) {
        return NextResponse.json(
          { error: "Invalid date format" },
          { status: 400 }
        );
      }

      // Match the date (ignoring time)
      query.createdAt = {
        $gte: new Date(parsedDate.setUTCHours(0, 0, 0, 0)), // Start of the day
        $lt: new Date(parsedDate.setUTCHours(23, 59, 59, 999)), // End of the day
      };
    }

    // Handle pagination
    const totalDocuments = await collection.countDocuments(query);
    const totalPages = Math.ceil(totalDocuments / limit);
    const skip = (page - 1) * limit;

    if (page > totalPages && totalPages > 0) {
      return NextResponse.json(
        { error: "Page number exceeds total pages", totalPages },
        { status: 400 }
      );
    }

    const contacts = await collection
      .find(query)
      .sort({ _id: -1 }) // Sort by _id in descending order
      .skip(skip)
      .limit(limit)
      .toArray();

    const reversedContacts = contacts; // not Reversing

    // Calculate individual status counts after filtering by flag
    const statusCountsAggregation = await collection
      .aggregate([
        { $match: query }, // Match with the filters (including flag, status, etc.)
        { $group: { _id: "$action", count: { $sum: 1 } } }, // Group by status and count
        { $project: { status: "$_id", count: 1, _id: 0 } }, // Format the output
      ])
      .toArray();

    // Calculate total status count after filtering by flag
    const totalStatusCount = statusCountsAggregation.reduce(
      (sum, status) => sum + status.count,
      0
    );

    return NextResponse.json({
      contacts: reversedContacts,
      totalPages,
      currentPage: page,
      statusCounts: statusCountsAggregation, // Array of individual status counts after flag filter
      totalStatusCount, // Total of all statuses after flag filter
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// Handle PUT requests to UPDATE an existing contact
export async function PUT(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("contacts");

    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid or missing ID" },
        { status: 400 }
      );
    }

    const { name, email, phoneNumber, action, calledAt, remark, course, remarkUpdatedAt } = await request.json();

    // Create updates object
    const updates: Partial<{
      name: string;
      email: string;
      phoneNumber: string;
      action: string;
      calledAt: any;
      remark: any;
      remarkUpdatedAt: any;
      course: string;
    }> = {};
    if (name) updates.name = name;
    if (email) updates.email = email;
    if (phoneNumber) updates.phoneNumber = phoneNumber;
    if (action) updates.action = action;
    if (calledAt) updates.calledAt = calledAt;
    if (remark) updates.remark = remark;
    if (course) updates.course = course;
    if (remarkUpdatedAt) updates.remarkUpdatedAt = remarkUpdatedAt;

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

    return NextResponse.json({ message: "Contact updated successfully" });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
// Handle DELETE requests to delete a contact by ID
export async function DELETE(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("contacts");

    // Extract the contact ID from the request URL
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

    return NextResponse.json({ message: "Contact deleted successfully" });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
