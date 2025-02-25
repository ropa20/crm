import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";
import * as moment from "moment-timezone"; // Import moment-timezone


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

        const now = moment.tz('Asia/Kolkata'); // Get current time in Kolkata
        const createdAtKolkata = now.toDate();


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
            createdAt: createdAtKolkata, // Store in Kolkata time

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
        const search = searchParams.get("search"); // Get the search term
        const date = searchParams.get("date"); // Get the date from the frontend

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
            // Handle paginated invoice retrieval with search and date
            const pageNumber = parseInt(page || "1", 10);
            const limitNumber = parseInt(limit || "10", 10);

            if (isNaN(pageNumber) || isNaN(limitNumber)) {
                return NextResponse.json({ error: "Invalid page or limit value" }, { status: 400 });
            }

            const skip = (pageNumber - 1) * limitNumber;

            let filter: any = {}; // Explicitly define filter as 'any'

            // Add search conditions if a search term is provided
            if (search) {
                filter.$or = [
                    { to: { $regex: search, $options: "i" } }, // Search by name (to field)
                    { mobile: { $regex: search, $options: "i" } }, // Search by mobile
                    { invoiceNumber: { $regex: search, $options: "i" } }, // Search by invoice number
                ];
            }

            //If date is a string
            if (date) {
              try {
                  // Parse the date string as local time, then convert to Kolkata time
                  const parsedDate = moment.tz(date, "YYYY-MM-DD", true, 'Asia/Kolkata');  // Use moment-timezone

                  if (parsedDate.isValid()) {
                      const startOfDayKolkata = parsedDate.clone().startOf('day').toDate();
                      const endOfDayKolkata = parsedDate.clone().endOf('day').toDate();

                      filter.date = { $gte: startOfDayKolkata, $lte: endOfDayKolkata };
                  } else {
                      console.warn("Invalid date format received:", date);
                      return NextResponse.json({ error: "Invalid date format" }, { status: 400 });
                  }
              } catch (error) {
                  console.error("Error parsing date:", error);
                  return NextResponse.json({ error: "Invalid date format" }, { status: 400 });
              }
            }

            const totalInvoices = await collection.countDocuments(filter);
            const totalPages = Math.ceil(totalInvoices / limitNumber);

            const invoices = await collection
                .find(filter) // Apply the filter to the find operation
                .sort({ createdAt: -1 }) // Ensure sorting by createdAt in descending order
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