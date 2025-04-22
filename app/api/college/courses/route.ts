import clientPromise from "@/app/lib/mongodb";
import { NextResponse } from "next/server";

// GET: Fetch all course names
export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db();
    const courses = await db.collection("courseNames").find({}).toArray();
    const names = courses.map((course) => course.name);
    return NextResponse.json(names);
  } catch (error) {
    console.error("Error fetching course names:", error);
    return NextResponse.json({ error: "Failed to fetch course names" }, { status: 500 });
  }
}

// POST: Add a new course name
export async function POST(req: Request) {
  try {
    const { name } = await req.json();

    if (!name || typeof name !== "string") {
      return NextResponse.json({ error: "Invalid course name" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db();
    const existing = await db.collection("courseNames").findOne({ name });

    if (existing) {
      return NextResponse.json({ message: "Course already exists" }, { status: 200 });
    }

    await db.collection("courseNames").insertOne({ name });

    return NextResponse.json({ message: "Course added" });
  } catch (error) {
    console.error("Error adding course name:", error);
    return NextResponse.json({ error: "Failed to add course name" }, { status: 500 });
  }
}
