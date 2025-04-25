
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
  
      const createdAt = new Date();
  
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
        paymentMode,
      createdAt: createdAt, // Store  time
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
        const search = searchParams.get("search");// Get the search term
        const dateRangeParam = searchParams.get("dateRange");  // Get dateRange
        const invoiceFor = searchParams.get("invoiceFor");// Get invoiceFor filter
        const countryApplyingFor = searchParams.get("countryApplyingFor");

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
                    { to: { $regex: search, $options: "i" } },
                    { mobile: { $regex: search, $options: "i" } },
                    { invoiceNumber: { $regex: search, $options: "i" } },
                ];
            }

            // Date Handling:  Check and parse dateRange
            if (dateRangeParam) {
                try {
                    const dateRange = JSON.parse(dateRangeParam);
                    const parsedStartDate = new Date(dateRange.startDate);
                    const parsedEndDate = new Date(dateRange.endDate);

                    // Ensure the start and end dates are valid
                    if (isNaN(parsedStartDate.getTime()) || isNaN(parsedEndDate.getTime())) {
                        console.warn("Invalid date format received in dateRange");
                        return NextResponse.json({ error: "Invalid date format in dateRange" }, { status: 400 });
                    }

                    // Correct date range filter
                    filter.date = {
                        $gte: parsedStartDate.toISOString(),  // Convert to ISO string for MongoDB
                        $lte: parsedEndDate.toISOString()     // Convert to ISO string for MongoDB
                    };
                } catch (error) {
                    console.error("Error parsing dateRange:", error);
                    return NextResponse.json({ error: "Invalid dateRange format" }, { status: 400 });
                }
            }
        // Add invoiceFor condition if provided
            if (invoiceFor) {
              filter.invoiceFor = { $regex: invoiceFor, $options: "i" };
            }

            if (countryApplyingFor) {
              filter.countryApplyingFor = { $regex: countryApplyingFor, $options: "i" };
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

      delete updates._id; // Prevent _id from being updated
     //Remove from createdAt updates
  delete updates.createdAt;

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