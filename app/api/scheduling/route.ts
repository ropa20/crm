// app/api/scheduling/route.ts (unchanged, manual delete still handled here)
import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

const getDb = async () => {
  const client = await clientPromise;
  return client.db();
};

// 🔥 NEW: Create BATCH + SLOTS in ONE API call (for admin panel)
export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    const body = await request.json();

    console.log("📥 POST /scheduling:", body);

    // 🔥 Check if it's Batch+Slots creation (new frontend flow)
    if (body.batch && Array.isArray(body.slots)) {
      const { batch, slots } = body;

      // 1. Validate batch data
      if (!batch.name || !batch.course) {
        return NextResponse.json({ error: "Batch name and course required" }, { status: 400 });
      }

      // 2. Create BATCH first
      const batchResult = await db.collection("batches").insertOne({
        name: batch.name,
        course: batch.course,
        classType: batch.classType || "Online",
        capacity: batch.capacity || 25,
        facultyId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const batchId = batchResult.insertedId;
      console.log("✅ Batch created:", batch.name, batchId);

      // 3. Create SLOTS linked to batch
      const slotResults = [];
      for (const slotData of slots) {
        const { date, timeSlot } = slotData;

        const slotResult = await db.collection("slots").insertOne({
          course: batch.course,
          batch: batchId,
          date,
          timeSlot,
          isActive: true,
          isBooked: false,
          availableSeats: batch.capacity || 25,
          totalSeats: batch.capacity || 25,
          students: [],
          createdAt: new Date(),
        });

        slotResults.push({
          success: true,
          slotId: slotResult.insertedId,
          date,
          timeSlot,
        });
      }

      console.log(`✅ ${slotResults.length} slots created for batch ${batchId}`);

      // 4. Return populated result
      const newBatch = await db.collection("batches").findOne({ 
        _id: batchId 
      });
      
      return NextResponse.json({
        success: true,
        batch: newBatch,
        slotsCreated: slotResults.length,
        slots: slotResults,
        message: `Batch "${batch.name}" created with ${slotResults.length} slots!`,
      });
    }

    // 🔥 OLD FLOW: Add slots to EXISTING batch
    const { batch: batchId, slots } = body;

    if (!batchId || !ObjectId.isValid(batchId)) {
      return NextResponse.json({ error: "Valid batch ID required" }, { status: 400 });
    }

    const batch = await db.collection("batches").findOne({ _id: new ObjectId(batchId) });
    if (!batch) {
      return NextResponse.json({ error: "Batch not found" }, { status: 404 });
    }

    if (!Array.isArray(slots) || slots.length === 0) {
      return NextResponse.json({ error: "Invalid slots array" }, { status: 400 });
    }

    console.log(`🆕 Adding ${slots.length} slots to batch ${batch.name}...`);
    const results: any[] = [];

    for (const slotData of slots) {
      const { date, timeSlot } = slotData;
      
      const exists = await db.collection("slots").findOne({
        batch: new ObjectId(batchId),
        date,
        timeSlot,
        isActive: true,
      });

      if (exists) {
        results.push({ success: false, error: "Slot exists", date, timeSlot });
        continue;
      }

      const slotResult = await db.collection("slots").insertOne({
        course: batch.course,
        batch: new ObjectId(batchId),
        date,
        timeSlot,
        isActive: true,
        isBooked: false,
        availableSeats: batch.capacity,
        totalSeats: batch.capacity,
        students: [],
        createdAt: new Date(),
      });

      results.push({
        success: true,
        slotId: slotResult.insertedId,
        date,
        timeSlot,
      });
    }

    return NextResponse.json({
      success: true,
      total: slots.length,
      created: results.filter(r => r.success).length,
      results,
    });

  } catch (err) {
    console.error("❌ POST /scheduling ERROR:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}


export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const { searchParams } = new URL(request.url);

    const type    = searchParams.get("type");
    const id      = searchParams.get("id");
    const batchId = searchParams.get("batchId");
    const isPublic = searchParams.get("public") === "true"; // kept but unused for now

    // ────────────────────────────────────────────────
    // 1. Fetch SINGLE item by ID (batch or slot)
    // ────────────────────────────────────────────────
    if (id && ObjectId.isValid(id)) {
      let collection: string;

      if (type === "batches") {
        collection = "batches";
      } else if (type === "slots") {
        collection = "slots";
      } else {
        return NextResponse.json(
          { error: "Invalid type. Use 'batches' or 'slots'" },
          { status: 400 }
        );
      }

      const item = await db.collection(collection).findOne({
        _id: new ObjectId(id),
      });

      if (!item) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }

      return NextResponse.json(item);
    }

    // ────────────────────────────────────────────────
    // 2. Fetch ALL batches
    // ────────────────────────────────────────────────
    if (type === "batches") {
      const batches = await db.collection("batches")
        .find()
        .sort({ createdAt: -1 }) // newest first – optional
        .toArray();

      return NextResponse.json(batches);
    }

    // ────────────────────────────────────────────────
    // 3. Fetch slots (filtered or all)
    // ────────────────────────────────────────────────
    const slotFilter: any = { isActive: true };

    // Filter by specific batch if batchId is provided
    if (batchId && ObjectId.isValid(batchId)) {
      slotFilter.batch = new ObjectId(batchId);
    }

    // Optional: you can add more filters later, e.g.
    // if (searchParams.get("upcoming") === "true") {
    //   slotFilter.date = { $gte: new Date().toISOString().split("T")[0] };
    // }

    const slots = await db.collection("slots")
      .aggregate([
        { $match: slotFilter },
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
    console.error("GET /scheduling error:", err);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

// PUT & DELETE remain unchanged...
export async function PUT(request: NextRequest) {
  try {
    const db = await getDb();
    const updates = await request.json();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") || updates.id;

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }

    const collection = updates.isActive !== undefined ? "slots" : "batches";
    
    const result = await db.collection(collection).updateOne(
      { _id: new ObjectId(id) },
      { 
        $set: { 
          ...updates,
          updatedAt: new Date()
        }
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({ message: `${collection.slice(0,-1)} updated` });
  } catch (error) {
    console.error("PUT error:", error);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const db = await getDb();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const type = searchParams.get("type");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }

    const collection = type === "batch" ? "batches" : "slots";
    const result = await db.collection(collection).deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE error:", err);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
