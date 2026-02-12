import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

const getDb = async () => {
  const client = await clientPromise;
  return client.db();
};

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    const body = await request.json();

    console.log("📥 POST /api/scheduling", body);

    // ──────────────────────────────────────────────────────────────
    // REQUIREMENT: Only allow adding slots to EXISTING batch
    // ──────────────────────────────────────────────────────────────
    const { batchId, slots } = body;

    if (!batchId || !ObjectId.isValid(batchId)) {
      return NextResponse.json(
        { error: "Valid batchId is required" },
        { status: 400 }
      );
    }

    if (!Array.isArray(slots) || slots.length === 0) {
      return NextResponse.json(
        { error: "slots must be a non-empty array" },
        { status: 400 }
      );
    }

    // Find the existing batch
    const batch = await db.collection("batches").findOne({
      _id: new ObjectId(batchId),
    });

    if (!batch) {
      return NextResponse.json({ error: "Batch not found" }, { status: 404 });
    }

    console.log(`Adding ${slots.length} slots to batch: ${batch.name} (${batchId})`);

    const results: any[] = [];

    for (const slotData of slots) {
      const { date, timeSlot } = slotData;

      if (!date || !timeSlot) {
        results.push({
          success: false,
          error: "date and timeSlot are required",
          provided: slotData,
        });
        continue;
      }

      // Prevent duplicate slot (same batch + date + timeSlot)
      const alreadyExists = await db.collection("slots").findOne({
        batch: new ObjectId(batchId),
        date,
        timeSlot,
        isActive: true,
      });

      if (alreadyExists) {
        results.push({
          success: false,
          error: "This slot already exists",
          date,
          timeSlot,
        });
        continue;
      }

      // Create the slot
      const slotResult = await db.collection("slots").insertOne({
        course: batch.course,
        batch: new ObjectId(batchId),
        date,                // e.g. "2025-04-15"
        timeSlot,            // e.g. "07:30 PM"
        isActive: true,
        isBooked: false,
        availableSeats: batch.capacity || 25,
        totalSeats: batch.capacity || 25,
        students: [],
        createdAt: new Date(),
      });

      results.push({
        success: true,
        slotId: slotResult.insertedId.toString(),
        date,
        timeSlot,
      });
    }

    const createdCount = results.filter(r => r.success).length;

    return NextResponse.json({
      success: true,
      batchId,
      batchName: batch.name,
      created: createdCount,
      totalRequested: slots.length,
      failed: slots.length - createdCount,
      results,
      message: createdCount > 0
        ? `${createdCount} slot${createdCount !== 1 ? "s" : ""} added successfully`
        : "No new slots were added (all already exist)",
    });
  } catch (err) {
    console.error("POST /api/scheduling error:", err);
    return NextResponse.json(
      { error: "Server error", details: (err as Error).message },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const { searchParams } = new URL(request.url);

    const type = searchParams.get("type");
    const id = searchParams.get("id");
    const batchId = searchParams.get("batchId");

    // Single item (batch or slot)
    if (id && ObjectId.isValid(id)) {
      const collection = type === "slots" ? "slots" : "batches";
      const item = await db.collection(collection).findOne({ _id: new ObjectId(id) });

      return item
        ? NextResponse.json(item)
        : NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // All batches
    if (type === "batches") {
      const batches = await db
        .collection("batches")
        .find()
        .sort({ name: 1 })
        .toArray();
      return NextResponse.json(batches);
    }

    // Slots (all or filtered by batch)
    const filter: any = { isActive: true };
      // Filter by specific batch if batchId is provided
    if (batchId && ObjectId.isValid(batchId)) {
      filter.batch = new ObjectId(batchId);
    }

    // Optional: you can add more filters later, e.g.
    // if (searchParams.get("upcoming") === "true") {
    //   slotFilter.date = { $gte: new Date().toISOString().split("T")[0] };
    // }

    const slots = await db.collection("slots")
      .aggregate([
        { $match: filter },
        {
          $lookup: {
            from: "batches",
            localField: "batch",
            foreignField: "_id",
            as: "batchInfo",
          },
        },
        { $unwind: { path: "$batchInfo", preserveNullAndEmptyArrays: true } },
        { $sort: { date: 1, timeSlot: 1 } }, // sort by date then time
      ])
      .toArray();

    return NextResponse.json({
      success: true,
      slots,
      count: slots.length,
      filteredByBatch: !!batchId,
    });
  } catch (err) {
    console.error("GET /api/scheduling error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// PUT - update batch or slot
export async function PUT(request: NextRequest) {
  try {
    const db = await getDb();
    const body = await request.json();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") || body.id;

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Valid ID required" }, { status: 400 });
    }

    const collection = body.isActive !== undefined ? "slots" : "batches";

    const result = await db.collection(collection).updateOne(
      { _id: new ObjectId(id) },
      { $set: { ...body, updatedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Updated" });
  } catch (err) {
    console.error("PUT error:", err);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

// DELETE - batch or slot
export async function DELETE(request: NextRequest) {
  try {
    const db = await getDb();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const type = searchParams.get("type");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Valid ID required" }, { status: 400 });
    }

    const collection = type === "batch" ? "batches" : "slots";
    const result = await db.collection(collection).deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE error:", err);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
