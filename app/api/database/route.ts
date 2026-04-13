import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";

// Handle GET requests
export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("database");

    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    const employeeId = url.searchParams.get("employeeId");

    // Pagination params
    const hasPage = url.searchParams.has("page");
    const hasLimit = url.searchParams.has("limit");
    const paginate = hasPage && hasLimit;

    let page = 1;
    let limit = 10;

    if (paginate) {
      page = parseInt(url.searchParams.get("page") || "1", 10);
      limit = parseInt(url.searchParams.get("limit") || "10", 10);

      if (isNaN(page) || page < 1 || isNaN(limit) || limit < 1) {
        return NextResponse.json(
          { error: "Invalid page or limit parameter" },
          { status: 400 }
        );
      }
    }

    // Fetch by ID
    if (id) {
      if (!ObjectId.isValid(id)) {
        return NextResponse.json(
          { error: "Invalid ID format" },
          { status: 400 }
        );
      }

      const database = await collection.findOne({
        _id: new ObjectId(id),
      });

      if (!database) {
        return NextResponse.json(
          { error: "No document found with that ID" },
          { status: 404 }
        );
      }

      return NextResponse.json(database, { status: 200 });
    }

    // ✅ Query Object
    const query: any = {};

if (employeeId) {
  query.$or = [
    { "employee.id": employeeId }, // single employee
    { employee: { $elemMatch: { id: employeeId } } } // multiple employee
  ];
}

    let totalDocuments = 0;
    let database;

    totalDocuments = await collection.countDocuments(query);

    if (paginate) {
      database = await collection
        .find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray();
    } else {
      database = await collection
        .find(query)
        .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
        .toArray();
    }

    return NextResponse.json(
      {
        //Not Reverse the order after fetching if needed (you are reversing after sorting by createdAt -1)
    // database.reverse();
        database,
        totalCount: totalDocuments,
        currentPage: paginate ? page : 1,
        totalPages: paginate
          ? Math.ceil(totalDocuments / limit)
          : 1,
      },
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


// POST
export async function POST(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("database");

    const { name, type } = await request.json();

    if (!name) {
      return NextResponse.json(
        { error: "Name is required." },
        { status: 400 }
      );
    }

    const now = new Date();
    const createdAt = new Date(
      now.toLocaleString("en-US", {
        timeZone: "Asia/Kolkata",
      })
    );

    const result = await collection.insertOne({
      name,
      type,
      createdAt,
    });

    return NextResponse.json(
      {
        message: "Database saved successfully",
        result,
      },
      { status: 201 }
    );
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}


// DELETE
export async function DELETE(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");

    const databaseCollection =
      db.collection("database");
    const studentCollection =
      db.collection("student-database-backup");

    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid or missing ID" },
        { status: 400 }
      );
    }

    const databaseDoc =
      await databaseCollection.findOne({
        _id: new ObjectId(id),
      });

    if (!databaseDoc) {
      return NextResponse.json(
        { error: "No document found" },
        { status: 404 }
      );
    }

    await databaseCollection.deleteOne({
      _id: new ObjectId(id),
    });

    const { deletedCount } =
      await studentCollection.deleteMany({
        databaseId: databaseDoc.databaseId,
      });

    return NextResponse.json(
      {
        message:
          "Database deleted successfully",
        deletedStudents: deletedCount,
      },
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


// PUT
export async function PUT(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("database");

    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    console.log("Original Request Body:", body);

    if (!body || Object.keys(body).length === 0) {
      console.error("No update data provided");
      return NextResponse.json(
        { error: "No update data provided" },
        { status: 400 }
      );
    }

    // Remove _id from the payload to avoid immutable field error
    const { _id, ...updateData } = body;

    await collection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    return NextResponse.json(
      { message: "Updated successfully" },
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