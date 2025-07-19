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
      invoiceFor,
      courseApplyingFor,
      countryApplyingFor,
      by,
      paymentMode
    } = await request.json();

    if (
      !to ||
      !mobile ||
      !date ||
      !invoiceNumber ||
      !items ||
      !Array.isArray(items)
    ) {
      return NextResponse.json(
        { error: "All required fields must be provided." },
        { status: 400 }
      );
    }

    // Check if invoiceNumber already exists
    const existingInvoice = await collection.findOne({ invoiceNumber });
    if (existingInvoice) {
      return NextResponse.json(
        {
          error:
            "Invoice number already exists. Please use a unique number.",
        },
        { status: 400 }
      );
    }

    // Parse and store the 'date' as a Date object:
    let parsedDate;
    try {
      parsedDate = new Date(date);
      if (isNaN(parsedDate.getTime())) {
        throw new Error("Invalid date format"); // Important for error handling
      }
    } catch (error) {
      console.error("Error parsing date:", error);
      return NextResponse.json(
        { error: "Invalid date format for 'date'" },
        { status: 400 }
      );
    }

    const now = new Date();

    const newInvoice = {
      to,
      mobile,
      date: parsedDate, // Store the parsed Date object
      gstNumber,
      from,
      address,
      bank,
      accNo,
      ifsc,
      upi,
      items,
      invoiceNumber,
      invoiceFor,
      countryApplyingFor,
      courseApplyingFor,
      by,
      createdAt: now,
      updatedAt: now, // Set updatedAt to now on creation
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
    const search = searchParams.get("search");
    const dateRangeParam = searchParams.get("dateRange");
    const invoiceFor = searchParams.get("invoiceFor");
    const countryApplyingFor = searchParams.get("countryApplyingFor");
    const pagination = searchParams.get("pagination");  // Get the pagination query parameter
    const saleEmp = searchParams.get("saleEmp");
console.log(saleEmp);

    // —————————————— 
    // Single‐invoice fetch
    // —————————————— 
    if (id) {
      if (!ObjectId.isValid(id)) {
        return NextResponse.json(
          { error: "Invalid invoice ID" },
          { status: 400 }
        );
      }
      const invoice = await collection.findOne({ _id: new ObjectId(id) });
      if (!invoice) {
        return NextResponse.json(
          { error: "Invoice not found" },
          { status: 404 }
        );
      }
      return NextResponse.json(invoice);
    }

    // —————————————— 
    // Paginated, filtered list
    // —————————————— 
    // If pagination is set to "manual", skip pagination
    if (pagination !== "manual") {
      const pageNumber = parseInt(page || "1", 10);
      const limitNumber = parseInt(limit || "10", 10);
      if (isNaN(pageNumber) || isNaN(limitNumber)) {
        return NextResponse.json(
          { error: "Invalid page or limit value" },
          { status: 400 }
        );
      }
      const skip = (pageNumber - 1) * limitNumber;

      const filter: any = {};

      // Text search
      if (search) {
        filter.$or = [
          { to: { $regex: search, $options: "i" } },
          { mobile: { $regex: search, $options: "i" } },
          { invoiceNumber: { $regex: search, $options: "i" } },
        ];
      }

      // Date‐range filter
      if (dateRangeParam) {
        try {
          const { startDate, endDate } = JSON.parse(dateRangeParam);
          const start = new Date(startDate);
          const end = new Date(endDate);
          if (isNaN(start.getTime()) || isNaN(end.getTime())) {
            return NextResponse.json(
              { error: "Invalid date format in dateRange" },
              { status: 400 }
            );
          }
          filter.date = {
            $gte: start.toISOString(),
            $lte: end.toISOString(),
          };
        } catch {
          return NextResponse.json(
            { error: "Invalid dateRange format" },
            { status: 400 }
          );
        }
      }

      // invoiceFor filter
      if (invoiceFor) {
        filter.invoiceFor = { $regex: invoiceFor, $options: "i" };
      }
      // countryApplyingFor filter
      if (countryApplyingFor) {
        filter.countryApplyingFor = { $regex: countryApplyingFor, $options: "i" };
      }
      if (saleEmp) {
        filter.salesEmployee = { $regex: saleEmp, $options: "i" };
      }
      const totalInvoices = await collection.countDocuments(filter);
      const totalPages = Math.ceil(totalInvoices / limitNumber);

      // Sort by updatedAt desc, then createdAt desc
      const invoices = await collection
        .find(filter)
        .sort({ updatedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNumber)
        .toArray();

      return NextResponse.json({ invoices, totalPages });
    } else {
      // If pagination is "manual", skip the pagination logic
      const filter: any = {};

      // Text search
      if (search) {
        filter.$or = [
          { to: { $regex: search, $options: "i" } },
          { mobile: { $regex: search, $options: "i" } },
          { invoiceNumber: { $regex: search, $options: "i" } },
        ];
      }
      // Date‐range filter
      if (dateRangeParam) {
        try {
          const { startDate, endDate } = JSON.parse(dateRangeParam);
          const start = new Date(startDate);
          const end = new Date(endDate);
          if (isNaN(start.getTime()) || isNaN(end.getTime())) {
            return NextResponse.json(
              { error: "Invalid date format in dateRange" },
              { status: 400 }
            );
          }
          filter.date = {
            $gte: start.toISOString(),
            $lte: end.toISOString(),
          };
        } catch {
          return NextResponse.json(
            { error: "Invalid dateRange format" },
            { status: 400 }
          );
        }
      }

      // invoiceFor filter
      if (invoiceFor) {
        filter.invoiceFor = { $regex: invoiceFor, $options: "i" };
      }
      // countryApplyingFor filter
      if (countryApplyingFor) {
        filter.countryApplyingFor = { $regex: countryApplyingFor, $options: "i" };
      }
      if (saleEmp) {
        filter.salesEmployee = { $regex: saleEmp, $options: "i" };
      }
      // Sort by updatedAt desc, then createdAt desc
      const invoices = await collection
        .find(filter)
        .sort({ updatedAt: -1, createdAt: -1 })
        .toArray();

      return NextResponse.json({ invoices });
    }
  } catch (error) {
    console.error("Error retrieving invoices:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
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
          return NextResponse.json(
              { error: "Invalid or missing ID" },
              { status: 400 }
          );
      }

    // Pull off any forbidden fields
      const incoming = await request.json();
      delete incoming._id;
      delete incoming.createdAt;

    // Always set updatedAt
      const now = new Date();
      incoming.updatedAt = now;

      if (incoming.date) {
          try {
              const parsedDate = new Date(incoming.date);
              if (isNaN(parsedDate.getTime())) {
                  return NextResponse.json(
                      { error: "Invalid date format for 'date'" },
                      { status: 400 }
                  );
              }
              incoming.date = parsedDate;
          } catch (error) {
              return NextResponse.json(
                  { error: "Invalid date format for 'date'" },
                  { status: 400 }
              );
          }
      }

      const result = await collection.updateOne(
          { _id: new ObjectId(id) },
          { $set: incoming }
      );

      if (result.matchedCount === 0) {
          return NextResponse.json(
              { error: "Invoice not found" },
              { status: 404 }
          );
      }

       // Optionally, return the updated document
      const updatedDoc = await collection.findOne({ _id: new ObjectId(id) });

      return NextResponse.json(
          { message: "Invoice updated successfully", id },
          { status: 200 }
      );
  } catch (error) {
      console.error("Error updating invoice:", error);
      return NextResponse.json(
          { error: "Internal Server Error" },
          { status: 500 }
      );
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