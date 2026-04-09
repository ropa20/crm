import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";

// Function to connect to MongoDB and get the HRs collection
async function getHRsCollection() {
  const client = await clientPromise;
  const db = client.db("mydatabase");
  return db.collection("hrs");
}

// POST API - Create HR
export async function POST(request: Request) {
  try {
    const hrData = await request.json();

    const hrsCollection = await getHRsCollection();
    const result = await hrsCollection.insertOne({
      ...hrData,
      createdAt: new Date(),
    });

    return NextResponse.json({
      message: "HR created successfully",
      hrId: result.insertedId,
    });
  } catch (error) {
    console.error("Failed to create HR:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// GET API - Fetch HR by ID or Get All HRs
export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  const email = url.searchParams.get("email");
  const searchTerm = url.searchParams.get("searchTerm");
  const location = url.searchParams.get("location");
  const status = url.searchParams.get("status");

  // Check if both page and limit are present
  const hasPagination =
    url.searchParams.has("page") && url.searchParams.has("limit");
  const page = hasPagination
    ? parseInt(url.searchParams.get("page") || "1", 10)
    : 1;
  const limit = hasPagination
    ? parseInt(url.searchParams.get("limit") || "10", 10)
    : 0;

  try {
    const hrsCollection = await getHRsCollection();

    // If an id is provided, return the single HR
    if (id) {
      if (!ObjectId.isValid(id)) {
        return NextResponse.json({ error: "Invalid HR ID" }, { status: 400 });
      }
      const hr = await hrsCollection.findOne({ _id: new ObjectId(id) });
      if (!hr) {
        return NextResponse.json({ error: "HR not found" }, { status: 404 });
      }
      return NextResponse.json(hr, { status: 200 });
    }

    // If an email is provided, return the single HR
    if (email) {
      const hr = await hrsCollection.findOne({ "basicField.email": email });
      if (!hr) {
        return NextResponse.json({ error: "HR not found" }, { status: 404 });
      }
      return NextResponse.json(hr, { status: 200 });
    }

    // Build the query (for search or get all)
    let query: any = {};
    if (searchTerm) {
      query = {
        $or: [
          { "basicField.name": { $regex: searchTerm, $options: "i" } },
          { "basicField.email": { $regex: searchTerm, $options: "i" } },
        ],
      };
    }
    if (location) {
      query["basicField.jobLocation"] = location;
    }
    if (status) {
      query["basicField.status"] = status;
    }

    if (hasPagination) {
      const totalHRs = await hrsCollection.countDocuments(query);
      const totalPages = Math.ceil(totalHRs / limit);

      const hrs = await hrsCollection
        .find(query)
        .sort({ _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray();

      if (!hrs || hrs.length === 0) {
        return NextResponse.json({ error: "No HRs found" }, { status: 404 });
      }

      return NextResponse.json(
        { hrs, totalHRs, totalPages, page, limit },
        { status: 200 }
      );
    } else {
      const hrs = await hrsCollection
        .find(query)
        .sort({ _id: -1 })
        .toArray();

      if (!hrs || hrs.length === 0) {
        return NextResponse.json({ error: "No HRs found" }, { status: 404 });
      }

      return NextResponse.json(hrs, { status: 200 });
    }
  } catch (error) {
    console.error("Error fetching HR:", error);
    return NextResponse.json(
      { error: "Failed to fetch HR" },
      { status: 500 }
    );
  }
}

// PUT API - Update HR by ID
export async function PUT(request: Request) {
  const updates = await request.json();

  const url = new URL(request.url);
  const id = url.searchParams.get("id") || updates.id;

  if (!id || !ObjectId.isValid(id)) {
    return NextResponse.json(
      { error: "Invalid or missing ID" },
      { status: 400 }
    );
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No valid fields to update" },
      { status: 400 }
    );
  }

  try {
    const hrsCollection = await getHRsCollection();
    const result = await hrsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updates }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { error: "No HR found with that ID" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "HR updated successfully" });
  } catch (error) {
    console.error("Failed to update HR:", error);
    return NextResponse.json(
      { error: "Failed to update HR" },
      { status: 500 }
    );
  }
}

// DELETE API - Delete HR by ID
export async function DELETE(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");

  if (!id || !ObjectId.isValid(id)) {
    return NextResponse.json(
      { error: "Invalid or missing ID" },
      { status: 400 }
    );
  }

  try {
    const hrsCollection = await getHRsCollection();
    const result = await hrsCollection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: "No HR found with that ID" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "HR deleted successfully" });
  } catch (error) {
    console.error("Failed to delete HR:", error);
    return NextResponse.json(
      { error: "Failed to delete HR" },
      { status: 500 }
    );
  }
}
