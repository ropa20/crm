import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/app/lib/mongodb";

// Handle GET requests to fetch all students or a specific student by ID
export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-leads");

    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const searchTerm = url.searchParams.get("searchTerm");
    const page = parseInt(url.searchParams.get("page") || "1", 10); // Default to page 1
    const limit = parseInt(url.searchParams.get("limit") || "10", 10); // Default to 10 items per page
    const timeFrame = url.searchParams.get("timeframe"); // Time frame filter
    const category = url.searchParams.get("category");
    const sortParam = url.searchParams.get("sort"); // If present, sort by statusUpdatedAt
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

    // Status filter: if status is TRANSFER or not ALL, otherwise ignore
    if (status) {
      if (status === "TRANSFER") {
        query.transferAt = { $exists: true };
      } else if (status !== "ALL") {
        query.status = status;
      }
    }
    if (date) {
      // Assumes date is provided in "YYYY-MM-DD" format.
      query.$expr = {
        $eq: [{ $substr: ["$createdAt", 0, 10] }, date]
      };
    } 
    if (calledAtDate) {
      // Compare only the first 10 characters of calledAt with the provided date (YYYY-MM-DD)
      query.$expr = { $eq: [{ $substr: ["$calledAt", 0, 10] }, calledAtDate] };
    }
    if (assigned) {
      query.to = assigned === "ASSIGNED" ? { $exists: true } : { $exists: false };
    }
    // Category filter
    if (category) {
      query.leadCategory = category;
    }
    if (course) {
      query.course = course;
    }
    if (assignId) {
      query["to.id"] = assignId;
    }
    // Search term filter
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

    // Build sorting query. If sortParam is present, sort by statusUpdatedAt; otherwise sort by createdAt.
    const sortQuery: any = {};
    if (sortParam) {
      sortQuery.statusUpdatedAt = -1;
    } else {
      sortQuery.createdAt = -1;
    }

    // Use MongoDB's pagination: countDocuments, then find with sort, skip and limit
    const totalCount = await collection.countDocuments(query);
    const totalPages = Math.ceil(totalCount / limit);
    const studentsForPage = await collection
      .find(query)
      .sort(sortQuery)
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();

    // Aggregation: clone the query and remove the status filter so that we count all statuses
    const aggregationQuery = { ...query };
    if (aggregationQuery.status) {
      delete aggregationQuery.status;
    }

    const statusAggregation = await collection
      .aggregate([
        { $match: aggregationQuery },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ])
      .toArray();

    const formattedStatusCounts = statusAggregation.reduce((acc, item) => {
      acc[item._id || "UNKNOWN"] = item.count;
      return acc;
    }, {});
   // Count total calls using a query that ignores the status filter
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
        students: studentsForPage,
        totalCount,
        totalPages,
        currentPage: page,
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

