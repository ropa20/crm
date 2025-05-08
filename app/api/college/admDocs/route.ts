import clientPromise from "@/app/lib/mongodb";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";

// GET: Fetch all admDoc names
export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db();
    const admDocs = await db.collection("admDocs").find({}).toArray();
    const names = admDocs.map((admDoc) => admDoc.name);
    return NextResponse.json(names);
  } catch (error) {
    console.error("Error fetching admDoc names:", error);
    return NextResponse.json({ error: "Failed to fetch admDoc names" }, { status: 500 });
  }
}

// POST: Add a new admDoc name
export async function POST(req: Request) {
  try {
    const { name } = await req.json();

    if (!name || typeof name !== "string") {
      return NextResponse.json({ error: "Invalid admDoc name" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db();
    const existing = await db.collection("admDocs").findOne({ name });

    if (existing) {
      return NextResponse.json({ message: "admDoc already exists" }, { status: 200 });
    }

    await db.collection("admDocs").insertOne({ name });

    return NextResponse.json({ message: "admDoc added" });
  } catch (error) {
    console.error("Error adding admDoc name:", error);
    return NextResponse.json({ error: "Failed to add admDoc name" }, { status: 500 });
  }
}

// Handle DELETE requests to delete a admDoc by ID
export async function DELETE(request: Request) {
  const url = new URL(request.url);
  const name = url.searchParams.get("name");
  if (!name) {
    return NextResponse.json(
      { error: "Missing `name` query parameter" },
      { status: 400 }
    );
  }

  try {
    const client = await clientPromise;
    const db = client.db();
    const admDocs = db.collection("admDocs"); // or your collection name

    const result = await admDocs.deleteOne({ name });
    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: `No admDoc found with name "${name}"` },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: `Deleted admDoc "${name}"` },
      { status: 200 }
    );
  } catch (err) {
    console.error("Error deleting admDoc by name:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}