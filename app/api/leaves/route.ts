import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import clientPromise from '@/app/lib/mongodb';

const COLLECTION_NAME = 'leaves';

export async function GET(request: NextRequest) {
  try {
    const client = await clientPromise;
    const db = client.db('mydatabase');
    const collection = db.collection(COLLECTION_NAME);

    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    const employeeId = url.searchParams.get('employeeId');
    const month = url.searchParams.get('month'); // yyyy-MM filter
    const year = url.searchParams.get('year'); // yyyy filter

    const query: any = {};
    if (id) {
      if (!ObjectId.isValid(id)) throw new Error('Invalid ID format');
      query._id = new ObjectId(id);
    }
    if (employeeId) {
      query['employee.id'] = employeeId;
    }
    if (month) {
      const [y, m] = month.split('-');
      const monthIndex = Number(m) - 1;
      const monthNames = [
        'January','February','March','April','May','June',
        'July','August','September','October','November','December'
      ];
      query['month.year'] = y;
      query['month.month'] = monthNames[monthIndex];
    } else if (year) {
      query['month.year'] = year;
    }

    const docs = await collection.find(query).toArray();
    return NextResponse.json(docs, { status: 200 });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message || 'Server Error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    const client = await clientPromise;
    const db = client.db('mydatabase');
    const collection = db.collection(COLLECTION_NAME);

    const result = await collection.insertOne(payload);
    const inserted = await collection.findOne({ _id: result.insertedId });
    return NextResponse.json(inserted, { status: 201 });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message || 'Server Error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid or missing ID' }, { status: 400 });
    }

    const payload = await request.json();
    const client = await clientPromise;
    const db = client.db('mydatabase');
    const collection = db.collection(COLLECTION_NAME);

    await collection.updateOne({ _id: new ObjectId(id) }, { $set: payload });
    const updated = await collection.findOne({ _id: new ObjectId(id) });
    return NextResponse.json(updated, { status: 200 });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message || 'Server Error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid or missing ID' }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db('mydatabase');
    const collection = db.collection(COLLECTION_NAME);

    await collection.deleteOne({ _id: new ObjectId(id) });
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message || 'Server Error' }, { status: 500 });
  }
}
