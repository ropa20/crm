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
  const courseName = url.searchParams.get("courseName");
  const streamName = url.searchParams.get("streamName");
  const state = url.searchParams.get("state");
  const city = url.searchParams.get("city");
  const ids = url.searchParams.get("ids");

  try {
    const collegesCollection = await getCollegesCollection();

    // Build the initial filter object
    const filter: any = {};
    // Filter by an array of IDs if provided in "ids" query parameter
    if (ids) {
      const idArray = ids.split(",").map((s) => s.trim()).filter(Boolean);
      if (idArray.length > 0) {
      filter._id = { $in: idArray.map((s) => new ObjectId(s)) };
      }
    } else if (id) {
      // Filter for a single ID
      if (!ObjectId.isValid(id)) {
        return NextResponse.json(
          { error: "Invalid college ID" },
          { status: 400 }
        );
      }
      filter._id = new ObjectId(id);
    }
    // Add filter for `country` if provided
    if (country) {
      if (country.toUpperCase() === "ALL") {
        // No filter for country, include all records
        delete filter.country;
      } else if (country.toUpperCase() === "INDIA") {
        filter.country = "INDIA"; // Return only Indian colleges
      } else if (country.toUpperCase() === "ABROAD") {
        filter.country = { $ne: "INDIA" }; // Return all colleges except those in India
      } else {
        filter.country = country; // Perform exact matching for other country values
      }
    }

    // Add filter for `state` if provided
    if (state) {
      filter.state = state;
    }

    // Add filter for `search` if provided
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { country: { $regex: search, $options: "i" } },
        { state: { $regex: search, $options: "i" } },
        { city: { $regex: search, $options: "i" } },
        { "courses.name": { $regex: search, $options: "i" } },
        { "courses.eligibility": { $regex: search, $options: "i" } },
        { "courses.stream": { $regex: search, $options: "i" } },
        { "courses.duration": { $regex: search, $options: "i" } },
        { "courses.applicationFee": { $regex: search, $options: "i" } },
        { "courses.admissionCharges": { $regex: search, $options: "i" } },
        { "courses.erpFee": { $regex: search, $options: "i" } },
        { "courses.internalExamFee": { $regex: search, $options: "i" } },
        { "courses.libraryMedicalFee": { $regex: search, $options: "i" } },
        { "courses.totalFeePerYear": { $regex: search, $options: "i" } },
        { "courses.tuitionFeePerYear": { $regex: search, $options: "i" } },
        { "courses.totalFeeFullCourse": { $regex: search, $options: "i" } },
        { "courses.subcourses.name": { $regex: search, $options: "i" } },
        { "courses.subcourses.eligibility": { $regex: search, $options: "i" } },
      ];
    }

    // Step 1: Filter by `courseName` if provided
    if (courseName) {
      const courseRegex = new RegExp(courseName, "i"); // Case-insensitive regex for course name
      filter.courses = {
        $elemMatch: {
          name: courseRegex, // Match the course name
        },
      };
    }

    // Fetch colleges based on the initial filter
    let colleges = await collegesCollection.find(filter).toArray();

    // Step 2: Further filter by `city` if provided
    if (city) {
      colleges = colleges.filter((college) => college.city === city);
    }

    // Step 3: Further filter by `streamName` if provided
    if (streamName) {
      const decodedStreamName = decodeURIComponent(streamName).trim().normalize();
      const escapedStreamName = decodedStreamName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const streamRegex = new RegExp(escapedStreamName, "i");
    
      colleges = colleges.filter((college) =>
        college.courses?.some((course: any) =>
          course.subcourses?.some((subcourse: any) => {
            const normalizedSubcourseName = subcourse.name.trim().normalize();
            // Matching
            const isDirectMatch = normalizedSubcourseName === decodedStreamName;  
            const isRegexMatch = streamRegex.test(normalizedSubcourseName);  
            const isSubstringMatch = normalizedSubcourseName.includes(decodedStreamName);  
            // Final result
            return isDirectMatch || isRegexMatch || isSubstringMatch;
          })
        )
      );
    }
    
    // Handle no results case
    if (colleges.length === 0) {
      return NextResponse.json([], { status: 200 }); // Return empty array if no colleges are found
    }

    // Reverse the colleges array before returning
    colleges.reverse();

    // Return the filtered (and reversed) colleges
    return NextResponse.json(colleges, { status: 200 });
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
