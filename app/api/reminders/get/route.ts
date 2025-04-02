import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const searchTerm = url.searchParams.get("searchTerm");
  const dateFilter = url.searchParams.get("date");
  const employeeId = url.searchParams.get("employeeId");
  const pageParam = url.searchParams.get("page");
  const limitParam = url.searchParams.get("limit");

  // Default pagination values
  const page = pageParam ? parseInt(pageParam, 10) : 1;
  const limit = limitParam ? parseInt(limitParam, 10) : 10;
  const skip = (page - 1) * limit;

  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");

    let query: any = {};

    let matchingLeadIds: ObjectId[] = [];

    // Search by Lead Name or Phone Number in student-leads
    if (searchTerm) {
      const leads = await db.collection("student-leads").find({
        $or: [
          { name: { $regex: searchTerm, $options: "i" } },
          { phoneNumber: { $regex: searchTerm, $options: "i" } },
        ],
      }).toArray();

      matchingLeadIds = leads.map((lead) => new ObjectId(lead._id));
      if (matchingLeadIds.length > 0) {
        query.leadId = { $in: matchingLeadIds.map((id) => id.toString()) };
      } else {
        return NextResponse.json({ success: true, reminders: [], totalReminders: 0, totalPages: 0 });
      }
    }

    if (dateFilter) {
      query.time = { $regex: `^${dateFilter}T`, $options: "i" };
    }
    if (employeeId) {
      query.employeeId = employeeId;
    }

    // Aggregation pipeline with $facet for pagination and total count
    const pipeline = [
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
      { $unwind: { path: "$lead", preserveNullAndEmptyArrays: true } },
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
    ];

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
