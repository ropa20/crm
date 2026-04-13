// ─── /api/todos/route.ts ──────────────────────────────────────────────────────
// Place this file at: app/api/todos/route.ts
// Handles GET (list) and POST (create)

import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

// ─── GET /api/todos?employeeId=xxx ────────────────────────────────────────────
export async function GET(req: NextRequest) {
  try {
    const client = await clientPromise;
    const db = client.db(); // uses default DB from URI

    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");

    if (!employeeId) {
      return NextResponse.json(
        { error: "employeeId required" },
        { status: 400 }
      );
    }

    const todos = await db
      .collection("todos")
      .find({ employeeId })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    return NextResponse.json(todos);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Server error" },
      { status: 500 }
    );
  }
}

// ─── POST /api/todos ──────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const client = await clientPromise;
    const db = client.db();

    const body = await req.json();
    const { employeeId, text, priority, done } = body;

    if (!employeeId || !text?.trim()) {
      return NextResponse.json(
        { error: "employeeId and text are required" },
        { status: 400 }
      );
    }

    const todo = {
      employeeId,
      text: text.trim(),
      priority: priority || "medium",
      done: done ?? false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("todos").insertOne(todo);

    return NextResponse.json(
      { _id: result.insertedId, ...todo },
      { status: 201 }
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Server error" },
      { status: 500 }
    );
  }
}