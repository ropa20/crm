import { NextResponse } from "next/server";
import clientPromise from "../../../../lib/mongodb";

async function ensureUniqueIndex() {
  const client = await clientPromise;
  const db = client.db("mydatabase");
  const collection = db.collection("student-leads");
  await collection.createIndex({ phoneNumber: 1 }, { unique: true });
}

export async function POST(request: Request) {
  try {
    await ensureUniqueIndex();

    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-leads");

    const students = await request.json();

    if (!Array.isArray(students) || students.length === 0) {
      return NextResponse.json(
        { error: "Invalid data format. Expected an array of student records." },
        { status: 400 },
      );
    }

    let insertedCount = 0;
    let skippedDuplicates = 0;

    let duplicateEntries: { phoneNumber: string; name: string }[] = [];

    const batchSize = 500;

    const existingNumbersSet = new Set(
      (
        await collection.find({}, { projection: { phoneNumber: 1 } }).toArray()
      ).map((doc) => doc.phoneNumber),
    );

    for (let i = 0; i < students.length; i += batchSize) {
      const batch = students.slice(i, i + batchSize);

      const validBatch: any[] = [];
      const duplicateBatch = new Set();

      for (const student of batch) {
        const numbers = [
          student.phoneNumber,
          student.phoneNumber1,
          student.phoneNumber2,
          student.phoneNumber3,
        ]
          .filter(Boolean)
          .map((n) => String(n).trim());

        if (numbers.length === 0) continue;

        const primaryPhone = numbers[0];

        if (
          existingNumbersSet.has(primaryPhone) ||
          duplicateBatch.has(primaryPhone)
        ) {
          duplicateEntries.push({
            phoneNumber: primaryPhone,
            name: student.name || "Unknown",
          });

          skippedDuplicates++;
          continue;
        }

        const phoneNumbers = [];

        if (numbers[0])
          phoneNumbers.push({ number: numbers[0], label: "primary" });

        if (numbers[1])
          phoneNumbers.push({ number: numbers[1], label: "secondary" });

        if (numbers[2])
          phoneNumbers.push({ number: numbers[2], label: "alternate" });

        validBatch.push({
          ...student,

          phoneNumber: primaryPhone, // keep existing structure

          phoneNumbers, // new structured phone array
        });

        duplicateBatch.add(primaryPhone);
      }

      if (validBatch.length > 0) {
        try {
          const result = await collection.insertMany(validBatch, {
            ordered: false,
          });

          insertedCount += result.insertedCount;

          validBatch.forEach((student) =>
            existingNumbersSet.add(student.phoneNumber),
          );
        } catch (error) {
          console.error("Insertion error:", error);
        }
      }
    }

    return NextResponse.json({
      message: "Data import completed",
      insertedCount,
      skippedDuplicates,
      duplicateEntries,
    });
  } catch (e) {
    console.error(e);

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
