import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";

export async function POST(request: Request) {
    try {
        const client = await clientPromise;
        const db = client.db("mydatabase");
        const collection = db.collection("invoices");

        const {
            to,
            mobile,
            date,
            gstNumber,
            from,
            address,
            bank,
            accNo,
            ifsc,
            upi,
            items,
            invoiceNumber,
        } = await request.json();

        if (!to || !mobile || !date || !invoiceNumber || !items || !Array.isArray(items)) {
            return NextResponse.json(
                { error: "All required fields must be provided." },
                { status: 400 }
            );
        }
        const now = new Date();
        const istOffset = 5.5 * 60 * 60 * 1000; // 5 hours 30 minutes in milliseconds
        const createdAt = new Date(now.getTime() + istOffset);
        const newInvoice = {
            to,
            mobile,
            date,
            gstNumber,
            from,
            address,
            bank,
            accNo,
            ifsc,
            upi,
            items,
            invoiceNumber,
            createdAt: createdAt, // Ensure createdAt is generated on the server and in ISO format
        };

        const result = await collection.insertOne(newInvoice);

        if (!result.insertedId) {
            console.error("Invoice insertion failed:", result);
            return NextResponse.json(
                { error: "Failed to create invoice" },
                { status: 500 }
            );
        }
        return NextResponse.json({
            message: "Invoice created successfully",
            id: result.insertedId,
        });
    } catch (error) {
        console.error("Error creating invoice:", error);
        return NextResponse.json(
            { error: "Internal Server Error" },
            { status: 500 }
        );
    }
}

export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("invoices");

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const page = searchParams.get("page");
    const limit = searchParams.get("limit");
    const date = searchParams.get("date");

    if (id) {
      // Handle single invoice retrieval
      if (!ObjectId.isValid(id)) {
        return NextResponse.json({ error: "Invalid invoice ID" }, { status: 400 });
      }

      const invoice = await collection.findOne({ _id: new ObjectId(id) });
      if (!invoice) {
        return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
      }

      return NextResponse.json(invoice);
    } else {
      // Build the query for paginated invoice retrieval
      const query: any = {};
      if (date) {
        // Filter invoices where the first 10 characters of createdAt equal the provided date (YYYY-MM-DD)
        query.$expr = { $eq: [{ $substr: ["$createdAt", 0, 10] }, date] };
      }

      const pageNumber = parseInt(page || "1", 10);
      const limitNumber = parseInt(limit || "10", 10);

      if (isNaN(pageNumber) || isNaN(limitNumber)) {
        return NextResponse.json({ error: "Invalid page or limit value" }, { status: 400 });
      }

      const skip = (pageNumber - 1) * limitNumber;

      const totalInvoices = await collection.countDocuments(query);
      const totalPages = Math.ceil(totalInvoices / limitNumber);

      const invoices = await collection
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNumber)
        .toArray();

      return NextResponse.json({ invoices, totalPages });
    }
  } catch (error) {
    console.error("Error retrieving invoices:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}


export async function PUT(request: Request) {
    try {
        const client = await clientPromise;
        const db = client.db("mydatabase");
        const collection = db.collection("invoices");

        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");

        if (!id || !ObjectId.isValid(id)) {
            return NextResponse.json({ error: "Invalid or missing ID" }, { status: 400 });
        }

        const { ...updates } = await request.json();

        delete updates._id;  // Prevent _id from being updated

        const result = await collection.updateOne(
            { _id: new ObjectId(id) },
            { $set: updates }
        );

        if (result.matchedCount === 0) {
            return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
        }

        return NextResponse.json({ message: "Invoice updated successfully", id });
    } catch (error) {
        console.error("Error updating invoice:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    try {
        const client = await clientPromise;
        const db = client.db("mydatabase");
        const collection = db.collection("invoices");

        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");

        if (!id || !ObjectId.isValid(id)) {
            return NextResponse.json({ error: "Invalid or missing ID" }, { status: 400 });
        }

        const result = await collection.deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount === 0) {
            return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
        }

        return NextResponse.json({ message: "Invoice deleted successfully" });
    } catch (error) {
        console.error("Error deleting invoice:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}