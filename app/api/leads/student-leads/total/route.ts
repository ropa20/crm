import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/app/lib/mongodb";

export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-leads");

    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const searchTerm = url.searchParams.get("searchTerm");
    const page = parseInt(url.searchParams.get("page") || "1", 10);
    const limit = parseInt(url.searchParams.get("limit") || "10", 10);
    const timeFrame = url.searchParams.get("timeframe");
    const category = url.searchParams.get("category");
    const sortParam = url.searchParams.get("sort"); // e.g. "ascending" or "descending"
    const assignId = url.searchParams.get("assignId");
    const assigned = url.searchParams.get("assigned");
    const date = url.searchParams.get("date");
    const calledAtDate = url.searchParams.get("calledAtDate");
    const course = url.searchParams.get("course");

    const today = new Date();
    const todayYear = today.getFullYear();
    const todayMonth = today.getMonth();
    const todayDate = today.getDate();

    // Calculate date ranges for weekly and monthly filters
    const startOfLastWeek = new Date(today);
    startOfLastWeek.setDate(todayDate - 6);
    const startOfMonth = new Date(todayYear, todayMonth, 1);

    // Build query for fetching students
    const query: any = {};

    // Status filter
    if (status) {
      if (status === "TRANSFER") {
        query.transferAt = { $exists: true };
      } else if (status !== "ALL") {
        query.status = status;
      }
    }
    if (date) {
      query.$expr = { $eq: [{ $substr: ["$createdAt", 0, 10] }, date] };
    }
    if (calledAtDate) {
      query.$expr = { $eq: [{ $substr: ["$calledAt", 0, 10] }, calledAtDate] };
    }
    if (assigned) {
      query.to = assigned === "ASSIGNED" ? { $exists: true } : { $exists: false };
    }
    if (category) {
      query.leadCategory = category;
    }
    if (course) {
      query.course = course;
    }
    if (assignId) {
      query["to.id"] = assignId;
    }
    if (searchTerm) {
      query.$or = [
        { name: { $regex: searchTerm, $options: "i" } },
        { "to.name": { $regex: searchTerm, $options: "i" } },
        {
          $expr: {
            $regexMatch: {
              input: { $toString: "$phoneNumber" },
              regex: searchTerm,
              options: "i",
            },
          },
        },
      ];
    }

    // Time frame filters
    if (timeFrame === "today") {
      const startOfToday = new Date(todayYear, todayMonth, todayDate);
      const endOfToday = new Date(todayYear, todayMonth, todayDate + 1);
      query.statusUpdatedAt = {
        $gte: startOfToday.toISOString(),
        $lt: endOfToday.toISOString(),
      };
    } else if (timeFrame === "weekly") {
      query.statusUpdatedAt = {
        $gte: startOfLastWeek.toISOString(),
        $lte: today.toISOString(),
      };
    } else if (timeFrame === "monthly") {
      query.statusUpdatedAt = {
        $gte: startOfMonth.toISOString(),
        $lte: today.toISOString(),
      };
    }

    // Build sorting query: by default, sort by createdAt descending (latest first)
    const sortQuery: any = {};
    if (sortParam && sortParam.toLowerCase() === "ascending") {
      sortQuery.createdAt = 1;
    } else {
      sortQuery.createdAt = -1;
    }

    let students;
    let totalCount;
    let currentPage = 1;
    let totalPages = 1;

    if (url.searchParams.has("page") && url.searchParams.has("limit")) {
      // Apply pagination
      const skip = (page - 1) * limit;
      students = await collection.find(query).sort(sortQuery).skip(skip).limit(limit).toArray();
      totalCount = await collection.countDocuments(query);
      currentPage = page;
      totalPages = Math.ceil(totalCount / limit);
    } else {
      // No pagination, fetch all matching documents
      students = await collection.find(query).sort(sortQuery).toArray();
      totalCount = students.length;
    }

    // If sortParam equals "descending", reverse the array (this reverses the default descending order to ascending)
    if (sortParam && sortParam.toLowerCase() === "descending") {
      students = students.reverse();
    }

    if (students.length === 0) {
      return NextResponse.json([], { status: 200 });
    }

    // Aggregation for status counts
    const aggregationQuery = { ...query };
    if (aggregationQuery.status) {
      delete aggregationQuery.status;
    }
    const statusAggregation = await collection.aggregate([
      { $match: aggregationQuery },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]).toArray();

    const formattedStatusCounts = statusAggregation.reduce((acc, item) => {
      acc[item._id || "UNKNOWN"] = item.count;
      return acc;
    }, {});

    // Count total calls (documents with a 'calledAt' field)
    const totalCallsQuery = { ...query };
    if (totalCallsQuery.status) {
      delete totalCallsQuery.status;
    }
    totalCallsQuery.calledAt = { $exists: true };
    const totalCallsCount = await collection.countDocuments(totalCallsQuery);
    formattedStatusCounts["TOTAL CALLS"] = totalCallsCount;

    // Count transfer leads (where transferAt exists)
    const transferCount = await collection.countDocuments({
      ...query,
      transferAt: { $exists: true },
    });

    return NextResponse.json(
      {
        students,
        totalCount,
        totalPages,
        currentPage,
        statusCounts: formattedStatusCounts,
        transferCount,
      },
      { status: 200 }
    );
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
