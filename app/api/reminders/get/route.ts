import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const searchTerm = url.searchParams.get("searchTerm");
  const dateFilter = url.searchParams.get("date");
  const employeeId = url.searchParams.get("employeeId")

  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");

    let query: any = {};

    let matchingLeadIds: ObjectId[] = [];

    // Search by Lead Name or Phone Number
    if (searchTerm) {
      const leads = await db.collection("student-leads").find({
        $or: [
          { name: { $regex: searchTerm, $options: "i" } },
          { phoneNumber: { $regex: searchTerm, $options: "i" } },
        ],
      }).toArray();

      matchingLeadIds = leads.map((lead) => new ObjectId(lead._id));

      if (matchingLeadIds.length > 0) {
        query.leadId = { $in: matchingLeadIds };
      } else {
        return NextResponse.json({ success: true, reminders: [] }); // No matches
      }
    }
    if (dateFilter) {
      query.time = { $regex: `^${dateFilter}T`, $options: "i" }; // Match "YYYY-MM-DDT" at the start
    }
    if (employeeId) {
      query.employeeId = employeeId;
    }
    // Fetch reminders
    const reminders = await db.collection("reminders").find(query).sort({ time: 1 }).toArray();

    console.log("Filtered Reminders:", reminders);

    return NextResponse.json({ success: true, reminders });
  } catch (error) {
    console.error("Error fetching reminders:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
