import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/app/lib/mongodb";
import { v4 as uuidv4 } from "uuid"; // To generate unique IDs for courses

async function getCollegesCollection() {
  const client = await clientPromise;
  const db = client.db("mydatabase");
  return db.collection("colleges");
}

// POST API - Add a Course to a College
export async function POST(request :any , { params }: { params: { id: string } }) {
  try {
    const { id } = params; // College ID
    const { name, eligibility, applicationDate } = await request.json();

    // Validate required fields
    if (!name || !eligibility || !applicationDate) {
      return NextResponse.json(
        { error: "All course fields (name, eligibility, applicationDate) are required" },
        { status: 400 }
      );
    }

    // Validate College ID
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid or missing college ID" }, { status: 400 });
    }

    const collegesCollection = await getCollegesCollection();

    // Generate unique ID for the course
    const newCourse = {
      courseId: uuidv4(), // Unique course ID
      name,
      eligibility,
      applicationDate,
      courses: [], // Initialize nested courses as an empty array
    };

    // Add the new course to the college's courses array
    const result = await collegesCollection.updateOne(
      { _id: new ObjectId(id) },
      //@ts-ignore
      { $push: { courses: newCourse } }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "No college found with the specified ID" }, { status: 404 });
    }

    return NextResponse.json({
      message: "Course added successfully",
      data: newCourse,
    });
  } catch (error) {
    console.error("Failed to add course:", error);
    return NextResponse.json({ error: "Failed to add course" }, { status: 500 });
  }
}

// PUT API - Update a Course in a College
//@ts-ignore
export async function PUT(request, { params }: { params: { id: string } }) {
  try {
    const { id } = params; // College ID
    const { courseId, name, eligibility, applicationDate } = await request.json();

    // Validate inputs
    if (!id || !ObjectId.isValid(id) || !courseId) {
      return NextResponse.json({ error: "Invalid or missing college/course ID" }, { status: 400 });
    }

    const collegesCollection = await getCollegesCollection();

    // Update the specific course in the courses array
    const result = await collegesCollection.updateOne(
      { _id: new ObjectId(id), "courses.id": courseId },
      {
        $set: {
          "courses.$.name": name,
          "courses.$.eligibility": eligibility,
          "courses.$.applicationDate": applicationDate,
        },
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Course updated successfully" });
  } catch (error) {
    console.error("Failed to update course:", error);
    return NextResponse.json({ error: "Failed to update course" }, { status: 500 });
  }
}

// DELETE API - Remove a Course from a College
//@ts-ignore
export async function DELETE(request, { params }: { params: { id: string } }) {
  try {
    const { id } = params; // College ID
    const { courseId } = await request.json();

    // Validate inputs
    if (!id || !ObjectId.isValid(id) || !courseId) {
      return NextResponse.json({ error: "Invalid or missing college/course ID" }, { status: 400 });
    }

    const collegesCollection = await getCollegesCollection();

    // Remove the course with the specified ID from the courses array
    const result = await collegesCollection.updateOne(
      { _id: new ObjectId(id) },
      //@ts-ignore
      { $pull: { courses: { id: courseId } } }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Course not found or college not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Course deleted successfully" });
  } catch (error) {
    console.error("Failed to delete course:", error);
    return NextResponse.json({ error: "Failed to delete course" }, { status: 500 });
  }
}
