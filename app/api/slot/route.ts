// app/api/slots/route.ts
import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

const getDb = async () => {
  const client = await clientPromise;
  return client.db();
};

// GET – Public (Website + CRM)
export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const { searchParams } = new URL(request.url);

    const course = searchParams.get("course");
    const batch = searchParams.get("batch");

    const filter: any = { isActive: true };

    if (course) filter.course = course;
    if (batch) filter.batch = batch;

    const slots = await db
      .collection("slots")
      .find(filter)
      .sort({ date: 1 })
      .toArray();

    return NextResponse.json({ success: true, slots });
  } catch (err) {
    console.error("GET /slots error:", err);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}

// POST – Admin only (CRM)
export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    const { course, date, timeSlot, batch } = await request.json();

    if (!course || !date || !timeSlot) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const exists = await db.collection("slots").findOne({
      course,
      date,
      timeSlot,
      batch: batch || null,
      isActive: true,
    });

    if (exists) {
      return NextResponse.json({ error: "Slot already exists" }, { status: 409 });
    }

    await db.collection("slots").insertOne({
      course,
      batch: batch || null,
      date,
      timeSlot,
      isActive: true,
      createdAt: new Date(),
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST /slots error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// DELETE – Admin only
export async function DELETE(request: NextRequest) {
  try {
    const db = await getDb();
    const id = new URL(request.url).searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }

    await db.collection("slots").deleteOne({ _id: new ObjectId(id) });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /slots error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
