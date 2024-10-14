// app/api/contact/route.ts
import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb"; // Adjust the path if necessary
import { ObjectId } from "mongodb";

export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("payments");

    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (id) {
      if (!ObjectId.isValid(id)) {
        return NextResponse.json(
          { error: "Invalid ID format" },
          { status: 400 }
        );
      }

      // Fetch a single blog by ID
      const payment = await collection.findOne({ _id: new ObjectId(id) });

      if (!payment) {
        return NextResponse.json(
          { error: "No document found with that ID" },
          { status: 404 }
        );
      }

      return NextResponse.json(payment);
    } else {
      // Fetch all blogs if no ID is provided
      const items = await collection.find({}).toArray();
      return NextResponse.json(items);
    }
  } catch (e) {
    console.error(e);
    return NextResponse.error();
  }
}
export async function POST(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("payments");

    const { name, email, phoneNumber, duration } = await request.json();

    // Basic validation (you can extend this as needed)
    if (!name || !email || !phoneNumber) {
      return NextResponse.json(
        { error: "Name, email, phone number and duration are required." },
        { status: 400 }
      );
    }

    // Insert the data into the MongoDB collection with a default 'type' of 'general'
    const result = await collection.insertOne({
      name,
      email,
      phoneNumber,
      duration,
      type: "payment", // Default value
    });

    return NextResponse.json({ message: "Proceed to checkout page", result });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
