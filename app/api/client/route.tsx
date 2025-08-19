import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";
import bcrypt from "bcryptjs"; // Use bcrypt for password hashing

// Function to connect to MongoDB and get the clients collection
async function getclientsCollection() {
  const client = await clientPromise;
  const db = client.db("mydatabase");
  return db.collection("clients");
}
async function getEmployeesCollection() {
  const client = await clientPromise;
  const db = client.db("mydatabase");
  return db.collection("employees");
}
// POST API - Create client
export async function POST(request: Request) {
  try {
    const clientData = await request.json();
    // const hashedPassword = await bcrypt.hash(clientData.password, 10);

    const clientsCollection = await getclientsCollection();
    const result = await clientsCollection.insertOne({
      ...clientData,
      createdAt: new Date(),
    });

    return NextResponse.json({
      message: "client created successfully",
      clientId: result.insertedId, // Include the client ID in the response
    });
  } catch (error) {
    console.error("Failed to create client:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  const clientType = url.searchParams.get("clientType");
  const search = url.searchParams.get("search");
  const page = parseInt(url.searchParams.get("page") || "1", 10);
  const limit = parseInt(url.searchParams.get("limit") || "10", 10);
  const rm = url.searchParams.get("rm");

  try {
    const clientsCollection = await getclientsCollection();

    if (id) {
      if (!ObjectId.isValid(id)) {
        return NextResponse.json({ error: "Invalid client ID" }, { status: 400 });
      }

      const client = await clientsCollection.findOne({ _id: new ObjectId(id) });

      if (!client) {
        return NextResponse.json({ error: "Client not found" }, { status: 404 });
      }

      return NextResponse.json(client, { status: 200 });
    }

    let query: any = {};

    if (clientType) {
      query.clientType = clientType;
    }
    if (rm) {
      if (!ObjectId.isValid(rm)) {
        return NextResponse.json({ error: "Invalid employee ID for rm" }, { status: 400 });
      }
    
      const employeesCollection = await getEmployeesCollection();
      const employee = await employeesCollection.findOne({ _id: new ObjectId(rm) });
    
      if (!employee) {
        return NextResponse.json({ error: "Employee not found for given ID" }, { status: 404 });
      }
    
      // Use the employee's email to match clients
      query["studentInfo.rm"] = employee.basicField.email;
    }
    
    if (search) {
      const searchQuery = {
        $or: [
          { "studentInfo.name": { $regex: search, $options: "i" } },
          { "studentInfo.email": { $regex: search, $options: "i" } },
          { "studentInfo.contact": { $regex: search, $options: "i" } },
        ],
      };
      query = { $and: [query, searchQuery] };
    }

    // Get total document count before pagination
    const totalCount = await clientsCollection.countDocuments(query);
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    if (page > totalPages && totalPages > 0) {
      return NextResponse.json(
        { error: "Page number exceeds total pages", totalPages },
        { status: 400 }
      );
    }

    const clients = await clientsCollection
      .find(query)
      .sort({ _id: -1 }) // Sort newest first
      .skip(skip)
      .limit(limit)
      .toArray();

    return NextResponse.json(
      {
        clients,
        totalPages,
        currentPage: page,
        totalCount,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching client:", error);
    return NextResponse.json(
      { error: "Failed to fetch client" },
      { status: 500 }
    );
  }
}

// PUT API - Update client by ID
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

    const clientsCollection = await getclientsCollection();
    const result = await clientsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updates }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { error: "No client found with that ID" },
        { status: 404 }
      );
    }

    return NextResponse.json({message: "client created successfully",
      clientId: id});
  } catch (error) {
    console.error("Failed to update client:", error);
    return NextResponse.json(
      { error: "Failed to update client" },
      { status: 500 }
    );
  }
}

// DELETE API - Delete client by ID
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
    const clientsCollection = await getclientsCollection();
    const result = await clientsCollection.deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: "No client found with that ID" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "client deleted successfully" });
  } catch (error) {
    console.error("Failed to delete client:", error);
    return NextResponse.json(
      { error: "Failed to delete client" },
      { status: 500 }
    );
  }
}
