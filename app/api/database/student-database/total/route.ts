import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";

export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-database");

    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const page = parseInt(url.searchParams.get("page") || "1", 10);
    const limit = parseInt(url.searchParams.get("limit") || "10", 10);

    const today = new Date();
    const todayYear = today.getFullYear();
    const todayMonth = today.getMonth();
    const todayDate = today.getDate();

    // Calculate date ranges for weekly and monthly filters
    const startOfLastWeek = new Date(today);
    startOfLastWeek.setDate(todayDate - 6);

    const startOfMonth = new Date(todayYear, todayMonth, 1);

    // Build the query
    let query: any = {};
    if (status) query.status = status;

    // Add date filters
    if (url.searchParams.get("timeFrame") === "TODAY") {
      const startOfToday = new Date(todayYear, todayMonth, todayDate);
      const endOfToday = new Date(todayYear, todayMonth, todayDate + 1);
      query.statusUpdatedAt = { $gte: startOfToday, $lt: endOfToday };
    } else if (url.searchParams.get("timeFrame") === "WEEKLY") {
      query.statusUpdatedAt = { $gte: startOfLastWeek, $lte: today };
    } else if (url.searchParams.get("timeFrame") === "MONTHLY") {
      query.statusUpdatedAt = { $gte: startOfMonth, $lte: today };
    }

    const students = await collection.find(query).toArray();
    const totalCount = students.length;

    return NextResponse.json(
      { students,
        
        totalCount },
      { status: 200 }
    );
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

