import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb"; // Adjust the path if necessary
import { ObjectId } from "mongodb";

// Handle POST requests to CREATE a new invoice
export async function POST(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("invoices");

    const {
      to,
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

    // Basic validation
    if (!to || !date || !invoiceNumber || !items || !Array.isArray(items)) {
      return NextResponse.json(
        { error: "All fields (to, date, invoiceNumber, gst, items) are required." },
        { status: 400 }
      );
    }

    const result = await collection.insertOne({
      to,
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
      createdAt: new Date(),
      download: false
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

    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (id) {
      if (!ObjectId.isValid(id)) {
        return NextResponse.json(
          { error: "Invalid ID format" },
          { status: 400 }
        );
      }

      const invoice = await collection.findOne({ _id: new ObjectId(id) });

      if (!invoice) {
        return NextResponse.json(
          { error: "No document found with that ID" },
          { status: 404 }
        );
      }

      return NextResponse.json(invoice);
    } else {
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

    const {
      to,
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
      download,
      pdfDownloadedAt
    } = await request.json();

    const updates: Partial<{
      to: string;
      date: string;
      gstNumber: string;
      from: string;
      address: string;
      bank: string;
      accNo: string;
      ifsc: string;
      upi: string;
      items: Array<object>;
      invoiceNumber: string;
      download: boolean;
      pdfDownloadedAt: string
    }> = {};

    if (to) updates.to = to;
    if (date) updates.date = date;
    if (gstNumber) updates.gstNumber = gstNumber;
    if (from) updates.from = from;
    if (address) updates.address = address;
    if (bank) updates.bank = bank;
    if (accNo) updates.accNo = accNo;
    if (ifsc) updates.ifsc = ifsc;
    if (upi) updates.upi = upi;
    if (items) updates.items = items;
    if (invoiceNumber) updates.invoiceNumber = invoiceNumber;
    if (download) updates.download = download;
    if (pdfDownloadedAt) updates.pdfDownloadedAt = pdfDownloadedAt;


    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No fields to update" },
        { status: 400 }
      );
    }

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

    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid or missing ID" },
        { status: 400 }
      );
    }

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
