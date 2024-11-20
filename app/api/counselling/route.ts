import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";
import bcrypt from "bcryptjs"; // Use bcrypt for password hashing

// Function to connect to MongoDB and get the counsellings collection
async function getCounsellingsCollection() {
  const client = await clientPromise;
  const db = client.db("mydatabase");
  return db.collection("counsellings");
}

// POST API - Create Counselling
export async function POST(request: Request) {
  try {
    const counsellingData = await request.json();
    // const hashedPassword = await bcrypt.hash(counsellingData.password, 10);

    const counsellingsCollection = await getCounsellingsCollection();
    const result = await counsellingsCollection.insertOne({
      ...counsellingData,
      createdAt: new Date(),
    });

    return NextResponse.json({
      message: "counselling created successfully",
      counsellingId: result.insertedId, // Include the counselling ID in the response
    });
  } catch (error) {
    console.error("Failed to create counselling:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// GET API - Fetch Counselling by ID or Get All Counsellings
export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  const email = url.searchParams.get("email");

  try {
    const counsellingsCollection = await getCounsellingsCollection();

    if (id) {
      if (!ObjectId.isValid(id)) {
        return NextResponse.json(
          { error: "Invalid counselling ID" },
          { status: 400 }
        );
      }

      const counselling = await counsellingsCollection.findOne({
        _id: new ObjectId(id),
      });
      if (!counselling) {
        return NextResponse.json(
          { error: "Counselling not found" },
          { status: 404 }
        );
      }
      return NextResponse.json(counselling, { status: 200 });
    } else if (email) {
      const counselling = await counsellingsCollection.findOne({
        "basicField.email": email,
      });
      if (!counselling) {
        return NextResponse.json(
          { error: "Counselling not found" },
          { status: 404 }
        );
      }
      return NextResponse.json(counselling, { status: 200 });
    } else {
      // If neither id nor email is provided, return all counsellings
      const counsellings = await counsellingsCollection.find().toArray();
      return NextResponse.json(counsellings, { status: 200 });
    }
  } catch (error) {
    console.error("Error fetching counselling:", error);
    return NextResponse.json(
      { error: "Failed to fetch counselling" },
      { status: 500 }
    );
  }
}
// PUT API - Update Counselling by ID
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

    const counsellingsCollection = await getCounsellingsCollection();
    const result = await counsellingsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updates }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { error: "No client found with that ID" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "counselling updated successfully" });
  } catch (error) {
    console.error("Failed to update counselling:", error);
    return NextResponse.json(
      { error: "Failed to update counselling" },
      { status: 500 }
    );
  }
}

// DELETE API - Delete Counselling by ID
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
    const counsellingsCollection = await getCounsellingsCollection();
    const result = await counsellingsCollection.deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: "No counselling found with that ID" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Counselling deleted successfully" });
  } catch (error) {
    console.error("Failed to delete counselling:", error);
    return NextResponse.json(
      { error: "Failed to delete counselling" },
      { status: 500 }
    );
  }
}
