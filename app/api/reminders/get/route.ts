import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

export async function GET(req: Request) {
  const url = new URL(req.url);
  // Get search parameters; note that searchTerm will be used against the joined lead object.
  const searchTerm = url.searchParams.get("searchTerm")?.trim();
  const dateFilter = url.searchParams.get("date");
  const employeeId = url.searchParams.get("employeeId");
  const notifiedParam = url.searchParams.get("notified");
  const pageParam = url.searchParams.get("page");
  const limitParam = url.searchParams.get("limit");

  // Default pagination values
  const page = pageParam ? parseInt(pageParam, 10) : 1;
  const limit = limitParam ? parseInt(limitParam, 10) : 10;
  const skip = (page - 1) * limit;

  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");

    // Build the query for reminders (excluding searchTerm which will be applied on the joined lead)
    let query: any = {};
    if (dateFilter) {
      query.time = { $regex: `^${dateFilter}T`, $options: "i" };
    }
    if (employeeId) {
      query.employeeId = employeeId;
    }
    if (notifiedParam !== null) {
      query.notified = notifiedParam === "true";
    }

    // Build the aggregation pipeline
    const pipeline: any[] = [
      { $match: query },
      {
        $lookup: {
          from: "student-leads",
          let: { leadId: { $toObjectId: "$leadId" } },
          pipeline: [
            { $match: { $expr: { $eq: ["$_id", "$$leadId"] } } }
          ],
          as: "lead"
        }
      },
      { $unwind: { path: "$lead", preserveNullAndEmptyArrays: true } }
    ];

    // If a search term is provided, add a $match stage to filter based on the joined lead object's name or phoneNumber
    if (searchTerm && searchTerm !== "") {
      pipeline.push({
        $match: {
          $or: [
            { "lead.name": { $regex: searchTerm, $options: "i" } },
            {
              $expr: {
                $regexMatch: {
                  input: { $toString: "$lead.phoneNumber" }, // Convert to string
                  regex: searchTerm,
                  options: "i",
                },
              },
            },
          ],
        },
      });
    }
    
    // Continue with sort, facet for pagination and total count
    pipeline.push(
      // Reverse order: sort by time descending
      { $sort: { time: -1 } },
      {
        $facet: {
          totalCount: [{ $count: "count" }],
          data: [
            { $skip: skip },
            { $limit: limit }
          ]
        }
      }
    );

    const results = await db.collection("reminders").aggregate(pipeline).toArray();
    const facetResult = results[0] || { totalCount: [], data: [] };
    const totalReminders = facetResult.totalCount[0] ? facetResult.totalCount[0].count : 0;
    const reminders = facetResult.data;

    const totalPages = Math.ceil(totalReminders / limit);

    console.log("Filtered Reminders:", reminders);

    return NextResponse.json({ success: true, reminders, totalReminders, totalPages });
  } catch (error) {
    console.error("Error fetching reminders:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
