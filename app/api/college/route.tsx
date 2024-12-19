import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";

// Function to connect to MongoDB and get the colleges collection
async function getCollegesCollection() {
  const client = await clientPromise;
  const db = client.db("mydatabase");
  return db.collection("colleges");
}

// POST API - Create College
export async function POST(request: Request) {
  try {
    const collegeData = await request.json();
    const collegesCollection = await getCollegesCollection();
    const result = await collegesCollection.insertOne({
      ...collegeData,
      createdAt: new Date(),
    });

    return NextResponse.json({
      message: "college created successfully",
      collegeId: result.insertedId, // Include the college ID in the response
    });
  } catch (error) {
    console.error("Failed to create college:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// GET API - Fetch College by ID or Get All Colleges
export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  const country = url.searchParams.get("country");
  const search = url.searchParams.get("search");

  try {
    const collegesCollection = await getCollegesCollection();

    if (id) {
      if (!ObjectId.isValid(id)) {
        return NextResponse.json(
          { error: "Invalid college ID" },
          { status: 400 }
        );
      }

      const college = await collegesCollection.findOne({
        _id: new ObjectId(id),
      });
      if (!college) {
        return NextResponse.json(
          { error: "College not found" },
          { status: 404 }
        );
      }
      return NextResponse.json(college, { status: 200 });
    } else if (country) {
      let filter = {};

      if (country.toUpperCase() === "INDIA") {
        filter = { country: "India" };
      } else if (country.toUpperCase() === "ABROAD") {
        filter = { country: { $ne: "India" } };
      }

      const colleges = await collegesCollection.find(filter).toArray();

      if (colleges.length === 0) {
        return NextResponse.json(
          { error: `No colleges found for country filter: ${country}` },
          { status: 404 }
        );
      }

      return NextResponse.json(colleges, { status: 200 });
    } else if (search) {
      const searchRegex = new RegExp(search, "i"); // Case-insensitive regex
      const colleges = await collegesCollection
        .find({
          $or: [
            { name: searchRegex }, // Search in the name field
            { location: searchRegex }, // Search in the location field
          ],
        })
        .toArray();

      if (colleges.length === 0) {
        return NextResponse.json(
          { error: `No colleges found matching search query: "${search}"` },
          { status: 404 }
        );
      }

      return NextResponse.json(colleges, { status: 200 });
    } else {
      // Return all colleges if no filters are applied
      const colleges = await collegesCollection.find().toArray();
      return NextResponse.json(colleges, { status: 200 });
    }
  } catch (error) {
    console.error("Error fetching college:", error);
    return NextResponse.json(
      { error: "Failed to fetch college" },
      { status: 500 }
    );
  }
}



// PUT API - Update College by ID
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
    // If updating the password, hash it before saving
    // if (updates.password) {
    //   updates.password = await bcrypt.hash(updates.password, 10);
    // }

    const collegesCollection = await getCollegesCollection();
    const result = await collegesCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updates }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { error: "No client found with that ID" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "college updated successfully" });
  } catch (error) {
    console.error("Failed to update college:", error);
    return NextResponse.json(
      { error: "Failed to update college" },
      { status: 500 }
    );
  }
}

// DELETE API - Delete College by ID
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
    const collegesCollection = await getCollegesCollection();
    const result = await collegesCollection.deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: "No college found with that ID" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "College deleted successfully" });
  } catch (error) {
    console.error("Failed to delete college:", error);
    return NextResponse.json(
      { error: "Failed to delete college" },
      { status: 500 }
    );
  }
}
