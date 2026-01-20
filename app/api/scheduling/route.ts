// app/api/scheduling/route.ts
import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

const getDb = async () => {
  const client = await clientPromise;
  return client.db();
};


// SINGLE API FOR EVERYTHING - Admin + Website
export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const { searchParams } = new URL(request.url);
    
    const type = searchParams.get("type"); // "slots", "batches"
    const course = searchParams.get("course");
    const batch = searchParams.get("batch");
    const id = searchParams.get("id");
    const isPublic = searchParams.get("public") === "true"; // WEBSITE USES THIS

    if (id && ObjectId.isValid(id)) {
      const collection = type === "batches" ? "batches" : "slots";
      const item = await db.collection(collection).findOne({ _id: new ObjectId(id) });
      return item ? NextResponse.json(item) : NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (type === "batches") {
      const batches = await db.collection("batches").find().toArray();
      return NextResponse.json(batches);
    }

    // SLOTS - Works for both WEBSITE & ADMIN
    const filter: any = { isActive: true };
    if (!isPublic && course) filter.course = course; // Admin filter
    if (batch) filter.batch = batch;

    const slots = await db.collection("slots")
      .find(filter)
      .sort({ date: 1 })
      .toArray();
      
    return NextResponse.json({ success: true, slots });
  } catch (err) {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}

// CREATE SLOT → Auto-creates BATCH → Visible everywhere instantly
export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    const body = await request.json();
    
    console.log("📥 POST /scheduling received:", body);

    // ✅ Handle both SINGLE and BULK requests automatically
    const { course, date, timeSlot, batch: manualBatchId, classType, capacity, slots } = body;

    // SINGLE slot (existing behavior - backward compatible)
    if (!slots) {
      return handleSingleSlot({ course, date, timeSlot, manualBatchId, classType, capacity });
    }

    // BULK slots (new functionality)
    if (!Array.isArray(slots) || slots.length === 0) {
      return NextResponse.json({ error: "Invalid slots array" }, { status: 400 });
    }

    console.log(`🆕 Creating ${slots.length} slots in bulk...`);
    const results: any[] = [];

    for (const slotData of slots) {
      const result = await handleSingleSlot({
        course,
        date: slotData.date,
        timeSlot: slotData.timeSlot,
        manualBatchId,
        classType,
        capacity,
      });
      
      if (result.success) {
        results.push(result);
      } else {
        console.warn(`⚠️ Failed slot:`, slotData.date, slotData.timeSlot);
      }
    }

    return NextResponse.json({
      success: true,
      total: slots.length,
      created: results.length,
      failed: slots.length - results.length,
      results,
    });

  } catch (err) {
    console.error("❌ POST /scheduling ERROR:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// ✅ Extract single slot logic to reusable function
async function handleSingleSlot({
  course,
  date,
  timeSlot,
  manualBatchId,
  classType,
  capacity,
}: {
  course: string;
  date: string;
  timeSlot: string;
  manualBatchId?: string;
  classType?: string;
  capacity?: number;
}) {
  const db = await getDb();

  if (!course || !date || !timeSlot) {
    return { success: false, error: "Missing required fields" };
  }

  // 1. AUTO-CREATE BATCH if no batch provided
  let batchId = manualBatchId;
  if (!batchId) {
    console.log("🆕 Creating new batch for slot...");
    
    const newBatch = await db.collection("batches").insertOne({
      name: `${course} - ${date} ${timeSlot}`,
      course,
      classType: classType || "group",
      capacity: capacity || 20,
      currentCount: 0,
      facultyId: null,
      slotDate: date,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    batchId = newBatch.insertedId.toString();
    console.log("✅ Batch created with ID:", batchId);
  }

  // 2. Check if slot already exists
  const exists = await db.collection("slots").findOne({
    course,
    date,
    timeSlot,
    batch: batchId,
    isActive: true,
  });

  if (exists) {
    return { success: false, error: "Slot already exists", date, timeSlot };
  }

  // 3. CREATE SLOT
  const slotResult = await db.collection("slots").insertOne({
    course,
    batch: batchId,
    date,
    timeSlot,
    isActive: true,
    createdAt: new Date(),
  });

  console.log("✅ Slot created:", date, timeSlot);
  return {
    success: true,
    slotId: slotResult.insertedId,
    batchId,
    date,
    timeSlot,
  };
}





// PUT – Update slot or batch
export async function PUT(request: NextRequest) {
  try {
    const db = await getDb();
    const updates = await request.json();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") || updates.id;

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid or missing ID" }, { status: 400 });
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
    }

    const collection = updates.isActive !== undefined ? "slots" : "batches";
    
    const result = await db.collection(collection).updateOne(
      { _id: new ObjectId(id) },
      { 
        $set: { 
          ...updates,
          ...(updates.updatedAt && { updatedAt: new Date() })
        }
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    return NextResponse.json({ message: `${collection.slice(0,-1)} updated successfully` });
  } catch (error) {
    console.error("PUT /scheduling error:", error);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

// DELETE – Delete slot or batch
export async function DELETE(request: NextRequest) {
  try {
    const db = await getDb();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const type = searchParams.get("type"); // "slot" or "batch"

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
    console.error("DELETE /scheduling error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
