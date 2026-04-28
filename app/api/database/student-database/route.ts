import { NextResponse } from "next/server";
import clientPromise from "../../../lib/mongodb";
import { ObjectId } from "mongodb";

/* ══════════════════════════════════════════════
   GET  /api/database/student-database
   All existing params PLUS:
     • nextYear=true  – filter NEXT YEAR status (point 4/13)
══════════════════════════════════════════════ */
export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-database");

    const url = new URL(request.url);
    const id            = url.searchParams.get("id");
    const databaseId    = url.searchParams.get("databaseId");
    const status        = url.searchParams.get("status");
    const searchTerm    = url.searchParams.get("searchTerm");
    const transferId    = url.searchParams.get("transferId");
    const sortParam     = url.searchParams.get("sort");
    const assignId      = url.searchParams.get("assignId");
    const course        = url.searchParams.get("course");
    const updated       = url.searchParams.get("updated");
    const assigned      = url.searchParams.get("assigned");
    const date          = url.searchParams.get("date");
    const calledAtDate  = url.searchParams.get("calledAtDate");
    const called        = url.searchParams.get("called");
    const nextYear      = url.searchParams.get("nextYear");   // NEW
    const createdDate   = url.searchParams.get("createdDate"); // NEW – ObjectId-based creation date filter
    const itemsPerPageDefault = 10;

    /* ── Single student ── */
    if (id) {
      if (!ObjectId.isValid(id))
        return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });
      const student = await collection.findOne({ _id: new ObjectId(id) });
      if (!student)
        return NextResponse.json({ error: "No student found with that ID" }, { status: 404 });
      return NextResponse.json(student, { status: 200 });
    }

    /* ── Build query ── */
    const query: any = {};
    if (databaseId) query.databaseId = databaseId;
    const employeeId = url.searchParams.get("employeeId");
    if (employeeId) {
      query.to = employeeId;
    }

    /* Status filter */
    if (status && status !== "ALL") {
      if (status === "TOTAL CALLS") {
        query.calledAt = { $exists: true, $ne: [] };
      } else if (status === "TRANSFER") {
        query.transferAt = { $exists: true };
      } else {
        query.status = status;
      }
    }

    /* Next Year shortcut (point 13) */
    if (nextYear === "true") query.status = "NEXT YEAR";

    if (transferId) query.transferTo = transferId;
    if (course && course !== "ALL") query.course = course;

    if (updated === "UPDATED") {
      query.status = { $exists: true, $ne: null };
    } else if (updated === "NOT UPDATED") {
      query.$or = [{ status: { $exists: false } }, { status: null }];
    }

    /* Date filter on statusUpdatedAt */
    if (date) {
      // Date Filter Implementation (for statusUpdatedAt)
      const s = new Date(date); s.setHours(0, 0, 0, 0);// Set to the beginning of the day
      const e = new Date(date); e.setHours(23, 59, 59, 999);// Set to the end of the day
      query.statusUpdatedAt = { $gte: s.toISOString(), $lte: e.toISOString() };
    }

    /* Date filter on calledAt */
    if (calledAtDate) {
      const s = new Date(calledAtDate); s.setHours(0, 0, 0, 0);
      const e = new Date(calledAtDate); e.setHours(23, 59, 59, 999);
      query.calledAt = { $elemMatch: { $gte: s.toISOString(), $lte: e.toISOString() } };
    }

    /* Filter by creation date using ObjectId timestamp (no createdAt field needed) */
    if (createdDate) {
      // Build start-of-day and end-of-day ObjectIds for the given date
      const dayStart = new Date(createdDate);   // YYYY-MM-DD parsed as local midnight
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd   = new Date(createdDate);
      dayEnd.setHours(23, 59, 59, 999);
      // ObjectId with a given timestamp = 4-byte big-endian seconds + 8 zero bytes
      const minId = ObjectId.createFromTime(Math.floor(dayStart.getTime() / 1000));
      const maxId = ObjectId.createFromTime(Math.floor(dayEnd.getTime()   / 1000) + 1);
      query._id = { $gte: minId, $lt: maxId };
    }

    /* Called / Not-Called */
    if (called === "CALLED") {
      if (query.calledAt) {
        query.$and = query.$and || [];
        query.$and.push({ calledAt: query.calledAt });
        query.$and.push({ calledAt: { $exists: true, $ne: [] } });
        delete query.calledAt;
      } else {
        query.calledAt = { $exists: true, $ne: [] };
      }
    } else if (called === "NOT-CALLED") {
      query.$and = query.$and || [];
      query.$and.push({ $or: [{ calledAt: { $exists: false } }, { calledAt: { $size: 0 } }] });
    }

    /* Search — DB-level, covers all pages */
    if (searchTerm?.trim()) {
      const s = searchTerm.trim();
      const searchConditions = [
        { name: { $regex: s, $options: "i" } },
        { email: { $regex: s, $options: "i" } },
        // 1. Plain String/Number fields (using $expr for $toString conversion)
        ...["phoneNumber","phoneNumber1","phoneNumber2","phoneNumber3"].map((f) => ({
          $expr: { $regexMatch: { input: { $toString: `$${f}` }, regex: s, options: "i" } },
        })),
        // 2. Array of objects: phoneNumbers: [{ number: "..." }, ...]
        { "phoneNumbers.number": { $regex: s, $options: "i" } },
        { "0.number": { $regex: s, $options: "i" } },
        { "1.number": { $regex: s, $options: "i" } },
        { "2.number": { $regex: s, $options: "i" } },
        // Also search callHistory numbers (NEW)
        { "callHistory.number": { $regex: s, $options: "i" } },
      ];
      if (query.$or) {
        query.$and = query.$and || [];
        query.$and.push({ $or: query.$or });
        query.$and.push({ $or: searchConditions });
        delete query.$or;
      } else {
        query.$or = searchConditions;
      }
    }

    /* Assigned filter */
    if (assigned === "ASSIGNED")   query.to = { $exists: true };// Only students with employee.id
    else if (assigned === "UNASSIGNED") query.to = { $exists: false }; // Only students WITHOUT employee.id (null or missing)
    if (assignId) query.to = assignId;

    /* Sort — newest first by default; pass sort=ascending to reverse */
    const sortQuery: any = {};
    if (sortParam?.toLowerCase() === "ascending") sortQuery._id = 1;
    else sortQuery._id = -1;  // default: newest first

    /* ── Pagination ── */
    const hasPagination = url.searchParams.has("page") && url.searchParams.has("limit");
    let students: any[], totalCount: number, currentPage = 1, totalPages = 1;

    if (hasPagination) {
      const page  = parseInt(url.searchParams.get("page")  || "1",  10);
      const limit = parseInt(url.searchParams.get("limit") || `${itemsPerPageDefault}`, 10);
      if (isNaN(page) || page < 1 || isNaN(limit) || limit < 1)
        return NextResponse.json({ error: "Invalid page or limit parameter" }, { status: 400 });
      const skip = (page - 1) * limit;
      [students, totalCount] = await Promise.all([
        collection.find(query).sort(sortQuery).skip(skip).limit(limit).toArray(),
        collection.countDocuments(query),
      ]);
      currentPage = page;
      totalPages  = Math.ceil(totalCount / limit);
    } else {
      students   = await collection.find(query).sort(sortQuery).toArray();
      totalCount = students.length;
    }

    if (students.length === 0 && !hasPagination)
      return NextResponse.json([], { status: 200 });

    /* ── Status count aggregation ── */
    const aggQuery: any = { ...query };
    delete aggQuery.status;
    delete aggQuery.calledAt;
    delete aggQuery.transferAt;
    if (aggQuery.$and) {
      aggQuery.$and = aggQuery.$and.filter(
        (clause: any) =>
          !clause.calledAt &&
          !(clause.$or && clause.$or.some((c: any) => c.calledAt !== undefined))
      );
      if (!aggQuery.$and.length) delete aggQuery.$and;
    }

    const [statusAggregation, totalCallsCount] = await Promise.all([
      collection.aggregate([{ $match: aggQuery }, { $group: { _id: "$status", count: { $sum: 1 } } }]).toArray(),
      collection.countDocuments({ ...aggQuery, calledAt: { $exists: true, $ne: [] } }),
    ]);

    const statusTotals: Record<string, number> = {};
    statusAggregation.forEach((item: any) => { statusTotals[item._id] = item.count; });
    statusTotals["TOTAL CALLS"] = totalCallsCount;

    return NextResponse.json(
      { students, totalCount, totalStatusCount: statusTotals, page: currentPage, totalPages },
      { status: 200 }
    );
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

/* ══════════════════════════════════════════════
   PUT  /api/database/student-database?id=...
   NEW fields:
     • callHistory       – [{number, timestamp}]  (per-number call log, point 7)
     • currentSituation  – string                 (points 8/9)
     • nextYearFollowUp  – boolean                (point 4)
══════════════════════════════════════════════ */
export async function PUT(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-database");

    const url = new URL(request.url);
    const id  = url.searchParams.get("id");
    if (!id || !ObjectId.isValid(id))
      return NextResponse.json({ error: "Invalid or missing ID" }, { status: 400 });

    const body = await request.json();
    const {
      name, email, phoneNumber, status, statusUpdatedAt, state,
      calledAt, callHistory, course, remark, remarkUpdatedAt,
      transferTo, transferFrom, transferAt,
      currentSituation, nextYearFollowUp,
    } = body;

    const updates: Record<string, any> = {};
    if (name              !== undefined) updates.name              = name;
    if (email             !== undefined) updates.email             = email;
    if (phoneNumber       !== undefined) updates.phoneNumber       = phoneNumber;
    if (state             !== undefined) updates.state             = state;
    if (calledAt          !== undefined) updates.calledAt          = calledAt;
    if (callHistory       !== undefined) updates.callHistory       = callHistory;      // NEW
    if (status            !== undefined) updates.status            = status;
    if (course            !== undefined) updates.course            = course;
    if (remark            !== undefined) updates.remark            = remark;
    if (remarkUpdatedAt   !== undefined) updates.remarkUpdatedAt   = remarkUpdatedAt;
    if (statusUpdatedAt   !== undefined) updates.statusUpdatedAt   = statusUpdatedAt;
    if (transferTo        !== undefined) updates.transferTo        = transferTo;
    if (transferFrom      !== undefined) updates.transferFrom      = transferFrom;
    if (transferAt        !== undefined) updates.transferAt        = transferAt;
    if (currentSituation  !== undefined) updates.currentSituation  = currentSituation; // NEW
    if (nextYearFollowUp  !== undefined) updates.nextYearFollowUp  = nextYearFollowUp; // NEW

    if (!Object.keys(updates).length)
      return NextResponse.json({ error: "No fields to update" }, { status: 400 });

    const result = await collection.updateOne({ _id: new ObjectId(id) }, { $set: updates });
    if (result.matchedCount === 0)
      return NextResponse.json({ error: "No document found with that ID" }, { status: 404 });

    return NextResponse.json({ message: "Student record updated successfully" });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

/* ══════════════════════════════════════════════
   DELETE  /api/database/student-database?id=...
══════════════════════════════════════════════ */
export async function DELETE(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-database");

    const url = new URL(request.url);
    const id  = url.searchParams.get("id");
    if (!id || !ObjectId.isValid(id))
      return NextResponse.json({ error: "Invalid or missing ID" }, { status: 400 });

    const result = await collection.deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 0)
      return NextResponse.json({ error: "No document found with that ID" }, { status: 404 });

    return NextResponse.json({ message: "Student record deleted successfully" });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

/* ══════════════════════════════════════════════
   POST  /api/database/student-database
   Multi-database search with pagination
══════════════════════════════════════════════ */
export async function POST(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("student-database");

    const { databaseIds, status, searchTerm, page = 1, limit = 10 } =
      await request.json();

    let query: any = {
      databaseId: { $in: databaseIds },
    };

    /* Search Filter */
    if (searchTerm?.trim()) {
      const s = searchTerm.trim();

      query.$or = [
        { name: { $regex: s, $options: "i" } },

        { $expr: { $regexMatch: { input: { $toString: "$phoneNumber" }, regex: s } } },
        { $expr: { $regexMatch: { input: { $toString: "$phoneNumber1" }, regex: s } } },
        { $expr: { $regexMatch: { input: { $toString: "$phoneNumber2" }, regex: s } } },
        { $expr: { $regexMatch: { input: { $toString: "$phoneNumber3" }, regex: s } } },

        { "phoneNumbers.number": { $regex: s, $options: "i" } },
        { "callHistory.number": { $regex: s, $options: "i" } },
      ];
    }

    if (status && status !== "ALL") {
      query.status = status;
    }

    const skip = (page - 1) * limit;

    const [students, totalCount, filteredDatabaseIds] = await Promise.all([
      collection.find(query).skip(skip).limit(limit).toArray(),
      collection.countDocuments(query),
      collection.distinct("databaseId", query), // ← THIS IS IMPORTANT
    ]);

    return NextResponse.json({
      students,
      filteredDatabaseIds,   // ← return this
      totalCount,
      totalPages: Math.ceil(totalCount / limit),
      currentPage: page,
    });

  } catch (e) {
    console.error("POST error:", e);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
