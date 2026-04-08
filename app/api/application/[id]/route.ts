import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    const { id } = params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid ID" },
        { status: 400 },
      );
    }

    const client = await clientPromise;
    const db = client.db();

    const result = await db
      .collection("applications")
      .deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { success: false, message: "Application not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Application deleted successfully",
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}

export async function PUT(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    const { id } = params;
    const body = await req.json();

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid ID" },
        { status: 400 },
      );
    }

    const client = await clientPromise;
    const db = client.db();

    const update: any = {
      $set: {
        updatedAt: new Date(),
      },
    };

    // -------- STATUS --------
    if (body.status) {
      update.$set.status = body.status;
    }

    // -------- DATA UPDATE --------
    if (body.data) {
      update.$set.data = body.data;
    }

    // -------- STEP UPDATE --------
    if (body.currentStep !== undefined) {
      update.$set.currentStep = body.currentStep;
    }

    // -------- PUSH REMARK --------
    if (body.remark) {
      update.$push = {
        ...(update.$push || {}),
        remarks: {
          text: body.remark,
          createdAt: new Date(),
        },
      };
    }

    // -------- PUSH FILE --------
    if (body.file) {
      update.$push = {
        ...(update.$push || {}),
        files: {
          ...body.file,
          uploadedAt: new Date(),
        },
      };
    }

    const result = await db
      .collection("applications")
      .updateOne({ _id: new ObjectId(id) }, update);

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { success: false, message: "Application not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Application updated successfully",
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
