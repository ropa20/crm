import { NextResponse } from "next/server";
import clientPromise from "../../../../../../lib/mongodb";
import { ObjectId } from "mongodb";
import { v4 as uuidv4 } from "uuid"; // Import UUID for generating unique IDs

// Function to connect to MongoDB and get the colleges collection
async function getCollegesCollection() {
  const client = await clientPromise;
  const db = client.db("mydatabase"); // Replace "mydatabase" with your database name
  return db.collection("colleges");
}

// POST API - Add a Sub-Course Inside a Specific Course
export async function POST(
  request: Request,
  { params }: { params: { id: string; courseId: string } }
) {
  try {
    const { id, courseId } = params; // College ID and Course ID
    const { name, fee } = await request.json(); // Name and fee of the sub-course to add

    console.log(id, courseId);

    // Input validation
    if (!name || !fee) {
      return NextResponse.json(
        { error: "Need all required fields (name, fee)" },
        { status: 400 }
      );
    }

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid or missing College ID" },
        { status: 400 }
      );
    }

    // Generate a unique ID for the sub-course
    const subCourseId = uuidv4();

    // Connect to MongoDB
    const collegesCollection = await getCollegesCollection();

    // Add the sub-course inside the specific course using $push and dynamic query
    const result = await collegesCollection.updateOne(
      { _id: new ObjectId(id), "courses.courseId": courseId },
      {
        //@ts-ignore
        $push: {
          "courses.$.courses": { id: subCourseId, name, fee },
        },
      }
    );

    // Check if the college or course was found
    if (result.matchedCount === 0) {
      return NextResponse.json(
        { error: "College or course not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Sub-course added successfully",
      subCourse: { id: subCourseId, name, fee },
    });
  } catch (error) {
    console.error("Error adding sub-course:", error);
    return NextResponse.json(
      { error: "Failed to add sub-course" },
      { status: 500 }
    );
  }
}


// DELETE API - Remove a Sub-Course
export async function DELETE(
  request: Request,
  { params }: { params: { id: string; courseId: string; subCourseId: string } }
) {
  try {
    const { id, courseId, subCourseId } = params;

    // Input validation
    if (!id || !ObjectId.isValid(id) || !courseId || !subCourseId) {
      return NextResponse.json(
        { error: "Invalid or missing IDs" },
        { status: 400 }
      );
    }

    const collegesCollection = await getCollegesCollection();

    // Remove the sub-course with the specified ID
    const result = await collegesCollection.updateOne(
      { _id: new ObjectId(id), "courses.id": courseId },
      {
        //@ts-ignore
        $pull: { "courses.$.courses": { id: subCourseId } },
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Sub-course not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Sub-course deleted successfully" });
  } catch (error) {
    console.error("Error deleting sub-course:", error);
    return NextResponse.json(
      { error: "Failed to delete sub-course" },
      { status: 500 }
    );
  }
}
