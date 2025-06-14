import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const searchTerm = url.searchParams.get("searchTerm")?.trim();
  const dateFilter = url.searchParams.get("date");
  const employeeId = url.searchParams.get("employeeId");
  const notifiedParam = url.searchParams.get("notified");
  const pageParam = url.searchParams.get("page");
  const limitParam = url.searchParams.get("limit");

  const page = pageParam ? parseInt(pageParam, 10) : 1;
  const limit = limitParam ? parseInt(limitParam, 10) : 10;
  const skip = (page - 1) * limit;

  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");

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

    const pipeline: any[] = [
      { $match: query },

      // Lookup from student-leads
      {
        $lookup: {
          from: "student-leads",
          let: { entityId: { $toObjectId: "$entityId" } },
          pipeline: [
            { $match: { $expr: { $eq: ["$_id", "$$entityId"] } } },
            { $project: { name: 1, phoneNumber: 1, type: { $literal: "lead" } } }
          ],
          as: "leadInfo"
        }
      },

      // Lookup from businesses
      {
        $lookup: {
          from: "businesses",
          let: { entityId: { $toObjectId: "$entityId" } },
          pipeline: [
            { $match: { $expr: { $eq: ["$_id", "$$entityId"] } } },
            { $project: { name: 1, phoneNumber: 1, type: { $literal: "business" } } }
          ],
          as: "businessInfo"
        }
      },

      // Merge the two sources (one of them will be empty)
      {
        $addFields: {
          entity: {
            $cond: {
              if: { $gt: [{ $size: "$leadInfo" }, 0] },
              then: { $arrayElemAt: ["$leadInfo", 0] },
              else: { $arrayElemAt: ["$businessInfo", 0] }
            }
          }
        }
      },

      // Optional filter based on searchTerm
      ...(searchTerm
        ? [{
            $match: {
              $or: [
                { "entity.name": { $regex: searchTerm, $options: "i" } },
                {
                  $expr: {
                    $regexMatch: {
                      input: { $toString: "$entity.phoneNumber" },
                      regex: searchTerm,
                      options: "i"
                    }
                  }
                }
              ]
            }
          }]
        : []),

      { $sort: { _id: -1 } },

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
    const totalReminders = facetResult.totalCount[0]?.count || 0;
    const reminders = facetResult.data;
    const totalPages = Math.ceil(totalReminders / limit);

    return NextResponse.json({ success: true, reminders, totalReminders, totalPages });

  } catch (error) {
    console.error("Error fetching reminders:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
