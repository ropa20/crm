import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const client = await clientPromise;
  const db = client.db("your_db_name");

  if (id) {
    const fee = await db.collection("fees").findOne({ _id: new ObjectId(id) });
    return NextResponse.json(fee);
  } else {
    const all = await db.collection("fees").find().toArray();
    return NextResponse.json(all);
  }
}

export async function POST(request: Request) {
  const data = await request.json();
  const client = await clientPromise;
  const db = client.db("your_db_name");
  data.createdAt = new Date();
  const res = await db.collection("fees").insertOne(data);
  return NextResponse.json({ ...data, _id: res.insertedId });
}

export async function PUT(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const data = await request.json();
  const client = await clientPromise;
  const db = client.db("your_db_name");
  data.updatedAt = new Date();
  await db
    .collection("fees")
    .updateOne({ _id: new ObjectId(id) }, { $set: data });
  return NextResponse.json({ ...data, _id: id });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const client = await clientPromise;
  const db = client.db("your_db_name");
  await db.collection("fees").deleteOne({ _id: new ObjectId(id) });
  return NextResponse.json({ success: true });
}
