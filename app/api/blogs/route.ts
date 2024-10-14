import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";

// Handle POST requests to CREATE a new blog post
export async function POST(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("blogs");

    const data = await request.json();

    // Destructure only the required fields from the incoming data
    const { title, metaDesc, category, desc, content, author, date, picture } =
      data;

    // Ensure that all required fields are provided
    if (
      !title ||
      !content ||
      !author ||
      !date ||
      !picture ||
      !metaDesc ||
      !category ||
      !desc
    ) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    // Create the blog object with only the necessary fields
    const newBlog = {
      title,
      metaDesc,
      category,
      desc,
      content,
      author,
      date,
      picture,
    };

    // Insert the new blog into the collection
    const result = await collection.insertOne(newBlog);

    return NextResponse.json(result);
  } catch (e) {
    console.error(e);
    return NextResponse.error();
  }
}
// Handle GET requests to READ all blogs or a specific blog by ID
export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("blogs");

    // Extract the blog ID from the request URL if provided
    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (id) {
      // Validate if id is a valid ObjectId before querying the database
      if (!ObjectId.isValid(id)) {
        return NextResponse.json(
          { error: "Invalid ID format" },
          { status: 400 }
        );
      }

      // Fetch a single blog by ID
      const blog = await collection.findOne({ _id: new ObjectId(id) });

      if (!blog) {
        return NextResponse.json(
          { error: "No document found with that ID" },
          { status: 404 }
        );
      }

      return NextResponse.json(blog);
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
// Handle PUT requests to UPDATE an existing blog post
export async function PUT(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("blogs");

    // Extract the blog ID from the request URL
    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid or missing ID" },
        { status: 400 }
      );
    }

    // Parse the incoming request data
    const data = await request.json();

    // Ensure there's at least one field to update
    const { title, metaDesc, category, desc, content, author, date, picture } =
      data;
    const updates: Partial<typeof data> = {};

    if (title) updates.title = title;
    if (metaDesc) updates.metaDesc = metaDesc;
    if (category) updates.category = category;
    if (desc) updates.desc = desc;
    if (content) updates.content = content;
    if (author) updates.author = author;
    if (date) updates.date = date;
    if (picture) updates.picture = picture;

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No fields to update" },
        { status: 400 }
      );
    }

    // Perform the update
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updates }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { error: "No document found with that ID" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Blog updated successfully" });
  } catch (e) {
    console.error(e);
    return NextResponse.error();
  }
}
// Handle DELETE requests to delete a blog by ID
export async function DELETE(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("blogs");

    // Extract the blog ID from the request URL
    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    // Perform the deletion
    const result = await collection.deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: "No document found with that ID" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Blog deleted successfully" });
  } catch (e) {
    console.error(e);
    return NextResponse.error();
  }
}
