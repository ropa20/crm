import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";
import { sendEmail } from "@/app/lib/ses";
import { welcomeEmail } from "@/app/email/welcomeEmail";

// ← Import your welcome email HTML template
// Handle GET requests to fetch all user or a specific user by ID
export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("users");

    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    const search = url.searchParams.get("search");
    const page = parseInt(url.searchParams.get("page") || "1", 10);
    const limit = parseInt(url.searchParams.get("limit") || "10", 10);

    if (id) {
      if (!ObjectId.isValid(id)) {
        return NextResponse.json(
          { error: "Invalid ID format" },
          { status: 400 }
        );
      }

      const user = await collection.findOne({ _id: new ObjectId(id) });

      if (!user) {
        return NextResponse.json(
          { error: "No document found with that ID" },
          { status: 404 }
        );
      }

      return NextResponse.json(user, { status: 200 });
    }

    const query: any = {};

    if (search) {
      query.$or = [{ name: { $regex: search, $options: "i" } }];
    }

    const totalCount = await collection.countDocuments(query);
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    const users = await collection
      .find(query)
      .sort({ _id: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    return NextResponse.json(
      { users, totalCount, totalPages, currentPage: page },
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


export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, phoneNumber } = body;

    if (!name || !email) {
      return NextResponse.json(
        { error: "Name and email are required" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("mydatabase");

    // Insert the new user
    const result = await db.collection("users").insertOne({
      name,
      email,
      phoneNumber,
      createdAt: new Date(),
    });

    const userId = result.insertedId;

    // ----------- 🎉 SEND WELCOME EMAIL HERE -------------
    await sendEmail({
      to: email,
      subject: "Welcome to Our Platform!",
      html: welcomeEmail(name), // HTML Email Template
    });
    // -----------------------------------------------------

    return NextResponse.json(
      { message: "User created & welcome email sent", userId },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("POST USER ERROR:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create user" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("users");

    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid or missing ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    if (!body || Object.keys(body).length === 0) {
      return NextResponse.json(
        { error: "No update data provided" },
        { status: 400 }
      );
    }

    // Fetch existing user to check if email changed
    const existingUser = await collection.findOne({ _id: new ObjectId(id) });
    if (!existingUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const oldEmail = existingUser.email;
    const newEmail = body.email;

    // Remove _id from update payload
    const { _id, ...updateData } = body;

    // Update user
    await collection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    /** =============================
     *  SEND WELCOME EMAIL IF CHANGED
     * ============================= */
    if (newEmail && newEmail !== oldEmail) {
      try {

const BASE_URL =
  process.env.NODE_ENV === "development"
    ? "http://localhost:3000"
    : "https://yastudy.com";


        // Call your email trigger API
        await fetch(`${BASE_URL}/api/email`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: id,
            subject: "Welcome to Our Platform!",
            html: welcomeEmail(existingUser.name || "User"),
          }),
        });

        console.log("Welcome email sent to:", newEmail);
      } catch (emailError) {
        console.error("Failed to send email:", emailError);
      }
    }

    return NextResponse.json(
      { message: "Document updated successfully" },
      { status: 200 }
    );
  } catch (e) {
    console.error("Error:", e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}


// Handle DELETE requests to delete a user record by ID
export async function DELETE(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  const client = await clientPromise;
  const db = client.db("mydatabase");
  const collection = db.collection("users");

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
        { error: "No user found with that ID" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("Failed to delete user:", error);
    return NextResponse.json(
      { error: "Failed to delete user" },
      { status: 500 }
    );
  }
}

