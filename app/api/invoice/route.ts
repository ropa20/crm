import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb"; // Adjust the path if necessary
import { ObjectId } from "mongodb";

// Handle POST requests to CREATE a new invoice
export async function POST(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("invoices");

    const { to, date, price, invoiceNumber, quantity, description, gst } = await request.json();

    // Basic validation
    if (!to || !date || !price || !invoiceNumber || !quantity || !description || !gst) {
      return NextResponse.json(
        { error: "All fields (to, date, price, invoiceNumber, quantity, description, gst) are required." },
        { status: 400 }
      );
    }

    const result = await collection.insertOne({
      to,
      date,
      price,
      invoiceNumber,
      quantity,
      description,
      gst,
    });

    return NextResponse.json({
      message: "Invoice saved successfully",
      result,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// Handle READ requests to fetch all invoices or a specific invoice by ID
export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("invoices");

    // Extract the invoice ID from the request URL if provided
    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (id) {
      // Validate if the id is a valid ObjectId before querying the database
      if (!ObjectId.isValid(id)) {
        return NextResponse.json(
          { error: "Invalid ID format" },
          { status: 400 }
        );
      }

      // Fetch a single invoice by ID
      const invoice = await collection.findOne({ _id: new ObjectId(id) });

      if (!invoice) {
        return NextResponse.json(
          { error: "No document found with that ID" },
          { status: 404 }
        );
      }

      return NextResponse.json(invoice);
    } else {
      // Fetch all invoices if no ID is provided
      const invoices = await collection.find({}).toArray();
      return NextResponse.json(invoices);
    }
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// Handle PUT requests to UPDATE an existing invoice
export async function PUT(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("invoices");

    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid or missing ID" },
        { status: 400 }
      );
    }

    const { to, date, price, invoiceNumber, quantity, description, gst } = await request.json();

    // Create updates object
    const updates: Partial<{
      to: string;
      date: string;
      price: string;
      invoiceNumber: string;
      quantity: string;
      description: string;
      gst: string;
    }> = {};

    if (to) updates.to = to;
    if (date) updates.date = date;
    if (price) updates.price = price;
    if (invoiceNumber) updates.invoiceNumber = invoiceNumber;
    if (quantity) updates.quantity = quantity;
    if (description) updates.description = description;
    if (gst) updates.gst = gst;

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

    return NextResponse.json({ message: "Invoice updated successfully" });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// Handle DELETE requests to delete an invoice by ID
export async function DELETE(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("invoices");

    // Extract the invoice ID from the request URL
    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid or missing ID" },
        { status: 400 }
      );
    }

    // Perform the deletion
    const result = await collection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: "No document found with that ID" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Invoice deleted successfully" });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
