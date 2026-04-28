import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/app/lib/mongodb";

const COLLECTION_NAME = "leaves";

const monthNames = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

export async function GET(request: NextRequest) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection(COLLECTION_NAME);

    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    const employeeId = url.searchParams.get("employeeId");
    const yearParam = url.searchParams.get("year");
    const monthParam = url.searchParams.get("month");
    const status = url.searchParams.get("status");

    // ── 1. Single document by ID ──────────────────────────────────────────
    if (id) {
      if (!ObjectId.isValid(id)) {
        return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });
      }
      const doc = await collection.findOne({ _id: new ObjectId(id) });
      return NextResponse.json(doc || {}, { status: 200 });
    }

    // ── 2. Employee view — returns plain array (ALL statuses, no filtering)
    if (employeeId) {
      const year = yearParam || new Date().getFullYear().toString();

      const query: any = {
        "employee.id": employeeId,
        "month.year": year,
      };

      // Only filter by status if explicitly requested (never default-filter)
      if (status && status !== "ALL") {
        query.status = status;
      }

      const records = await collection
        .find(query)
        .sort({ appliedAt: -1 })
        .toArray();

      // Always return a plain array — never { records, summary }
      // This keeps page.tsx parsing simple and bug-free
      return NextResponse.json(records, { status: 200 });
    }

    // ── 3. Admin view — all docs with optional filters ────────────────────
    const query: any = {};

    if (yearParam) {
      query["month.year"] = yearParam;
    }
    if (monthParam) {
      query["month.month"] = monthParam;
    }
    if (status && status !== "ALL") {
      query.status = status;
    }

    const docs = await collection
      .find(query)
      .sort({ appliedAt: -1 })
      .toArray();

    return NextResponse.json(docs, { status: 200 });

  } catch (error: any) {
    console.error("GET /api/leaves error:", error);
    return NextResponse.json(
      { error: error.message || "Server Error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();

    // Default status to PENDING
    if (!payload.status) payload.status = "PENDING";
    if (!payload.appliedAt) payload.appliedAt = new Date().toISOString();

    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection(COLLECTION_NAME);

    // Optional: enforce leave category limits (CL / SL / UNPAID)
    const employeeId = payload?.employee?.id;
    const year = payload?.month?.year;

    if (employeeId && year && Array.isArray(payload.leaves)) {
      const existing = await collection
        .find({ "employee.id": employeeId, "month.year": year })
        .toArray();

      let totalCL = 0, totalSL = 0;
      existing.forEach((doc: any) => {
        doc.leaves?.forEach((l: any) => {
          const days = typeof l.leave_days === "number" ? l.leave_days : 1;
          if (l.category === "CL") totalCL += days;
          if (l.category === "SL") totalSL += days;
        });
      });

    payload.leaves = payload.leaves.map((leave: any) => {
  let category = leave.category;

  // default only if category missing
  if (!category) category = "CL";

  // fix half day calculation
  const days =
    typeof leave.leave_days === "number"
      ? leave.leave_days
      : leave.type === "Half Day"
      ? 0.5
      : 1;

  if (category === "CL" && totalCL >= 12) category = "UNPAID";
  if (category === "SL" && totalSL >= 12) category = "UNPAID";

  return {
    ...leave,
    category,
    leave_days: days, // <-- important fix
  };
});
    }

    const result = await collection.insertOne(payload);
    const inserted = await collection.findOne({ _id: result.insertedId });
    return NextResponse.json(inserted, { status: 201 });

  } catch (error: any) {
    console.error("POST /api/leaves error:", error);
    return NextResponse.json(
      { error: error.message || "Server Error" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid or missing ID" },
        { status: 400 }
      );
    }

    const payload = await request.json();
    const { _id, ...updateData } = payload;

    // Stamp reviewedAt when admin approves or rejects
    if (updateData.status === "APPROVED" || updateData.status === "REJECTED") {
      if (!updateData.reviewedAt) {
        updateData.reviewedAt = new Date().toISOString();
      }
    }

    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection(COLLECTION_NAME);

    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }  // _id is now excluded — no immutable field error
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { error: "Leave record not found" },
        { status: 404 }
      );
    }

    const updated = await collection.findOne({ _id: new ObjectId(id) });
    return NextResponse.json(updated, { status: 200 });

  } catch (error: any) {
    console.error("PUT /api/leaves error:", error);
    return NextResponse.json(
      { error: error.message || "Server Error" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid or missing ID" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection(COLLECTION_NAME);

    await collection.deleteOne({ _id: new ObjectId(id) });
    return NextResponse.json({ success: true }, { status: 200 });

  } catch (error: any) {
    console.error("DELETE /api/leaves error:", error);
    return NextResponse.json(
      { error: error.message || "Server Error" },
      { status: 500 }
    );
  }
}
