import { NextRequest, NextResponse} from "next/server";
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";
import axios from "axios";
import { sendEmail } from "@/app/lib/ses";
import { generateNewTaskEmail } from "@/app/email/new-task-notification";
import jwt from "jsonwebtoken";

const SOCKET_URL  = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000";
const JWT_SECRET = process.env.JWT_SECRET;
/**
 * 🔥 CRITICAL: Always store dueDate in UTC midnight format
 * so DB keeps: 2026-02-26T00:00:00.000+00:00
 */
function toUTC(dateStr: string | null) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0)
  );
}

//HANDLE GET REQUEST
export async function GET(request: NextRequest) {
  try {
    // ── Authentication ──────────────────────────────────────────────────
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null;

    if (!token) {
      return NextResponse.json({ error: "Unauthorized - No token provided" }, { status: 401 });
    }

    let payload: any;
    try {
      payload = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 });
    }

    const userId = payload.id;
    if (!userId || !ObjectId.isValid(userId)) {
      return NextResponse.json({ error: "Invalid user ID in token" }, { status: 401 });
    }

    const client = await clientPromise;
    const db = client.db("mydatabase");

    const admin = await db.collection("admins").findOne({ _id: new ObjectId(userId) });
    const isAdmin = !!admin;

    const url = new URL(request.url);
    const employeeIdParam = url.searchParams.get("employeeId");
    const id = url.searchParams.get("id");
    const status = url.searchParams.get("status");
    const priority = url.searchParams.get("priority");
    const search = url.searchParams.get("search");
    const dueDateParam = url.searchParams.get("dueDate");
    const startDate = url.searchParams.get("startDate");
    const endDate = url.searchParams.get("endDate");
    const page = parseInt(url.searchParams.get("page") || "1", 10);
    const limit = parseInt(url.searchParams.get("limit") || "10", 10);

    // ── SINGLE TASK ─────────────────────────────────────────────────────
    if (id) {
      if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });

      const task = await db.collection("tasks").findOne({ _id: new ObjectId(id) });
      if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

      if (!isAdmin && task.employee?.id !== userId && task.by?.employeeId !== userId) {
        const hasSubtask = task.subtasks?.some((st: any) => st?.assignedTo?.id === userId);
        if (!hasSubtask) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const progress = task.subtasks?.length
        ? Math.round((task.subtasks.filter((s: any) => s.completed === true).length / task.subtasks.length) * 100)
        : 0;

      return NextResponse.json({
        ...task,
        dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : null,
        subtaskProgress: progress,
        "employee.name": task.employee?.name || "Unassigned",
        "employee.assignedAt": task.employee?.assignedAt || null,
        "by.employeeName": task.by?.employeeName || "System",
      });
    }

    // LIST – Permission + filters
    const query: any = {};

    if (!isAdmin) {
      if (employeeIdParam && employeeIdParam !== userId) {
        return NextResponse.json({ error: "Forbidden: You can only view your own tasks" }, { status: 403 });
      }

      query.$or = [
        { "employee.id": userId },
        { "by.employeeId": userId },
        { "subtasks.assignedTo.id": userId }
      ];
    } else {
      if (employeeIdParam) query["employee.id"] = employeeIdParam;
    }

    if (status) query.status = status;
    if (priority) query.priority = priority;

    // Handle dueDate as upper bound (existing)
    if (dueDateParam) {
      const maxDate = new Date(dueDateParam);
      maxDate.setUTCHours(23, 59, 59, 999);
      query.dueDate = { ...(query.dueDate || {}), $lte: maxDate };
    }

    // ── DATE RANGE FILTER ON assignedAt (handles string format) ────────
    if (startDate || endDate) {
      const andConditions: any[] = [];
      if (startDate) {
        const startISO = `${startDate}T00:00:00.000Z`;
        andConditions.push({ "employee.assignedAt": { $gte: new Date(startISO) } });
      }
      if (endDate) {
        const endISO = `${endDate}T23:59:59.999Z`;
        andConditions.push({ "employee.assignedAt": { $lte: new Date(endISO) } });
      }
      if (andConditions.length > 0) query.$and = andConditions;
    }

    if (search) {
      query.$or = query.$or || [];
      query.$or.push(
        { name: { $regex: search, $options: "i" } },
        { "employee.name": { $regex: search, $options: "i" } },
        { "by.employeeName": { $regex: search, $options: "i" } }
      );
    }

    // ── Aggregations ───────────────────────────────────────────────────
    const statusCountsAgg = await db.collection("tasks").aggregate([
      { $match: query },
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]).toArray();

    const statusCounts: Record<string, number> = { PENDING: 0, PROGRESS: 0, REVIEW: 0, BLOCKED: 0, DONE: 0, OVERDUE: 0 };
    statusCountsAgg.forEach(item => { statusCounts[item._id] = item.count; });

    const totalCount = await db.collection("tasks").countDocuments(query);

    // ── DELAYED TASKS ──────────────────────────────────────────────────
    const now = new Date();
    const delayedQuery = { ...query, $or: [{ status: "OVERDUE" }, { status: "BLOCKED", dueDate: { $lt: now } }] };
    const delayedCount = await db.collection("tasks").countDocuments(delayedQuery);
    const delayedPercentage = totalCount > 0 ? ((delayedCount / totalCount) * 100).toFixed(1) : "0.0";

    // ── REOPENED COUNT ─────────────────────────────────────────────────
    const reopenedQuery = { ...query, reopenedAt: { $exists: true, $ne: null } };
    const reopenedCount = await db.collection("tasks").countDocuments(reopenedQuery);

// ── MONTHLY COMPLETED TASKS – NOW RESPECTS DATE RANGE FILTER ───────
    const monthlyCompletedAgg = await db.collection("tasks").aggregate([
      { $match: { ...query, status: "DONE", statusUpdatedAt: { $exists: true, $type: "date" } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$statusUpdatedAt" } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]).toArray();

    const monthlyCompleted: Record<string, number> = {};
    monthlyCompletedAgg.forEach(item => { monthlyCompleted[item._id] = item.count; });

    // ── AVERAGE COMPLETION TIME (also handles string assignedAt) ────────
    const completionTimesAgg = await db.collection("tasks").aggregate([
      { $match: { ...query, status: "DONE", "employee.assignedAt": { $exists: true }, statusUpdatedAt: { $exists: true, $type: "date" } } },
      { $project: { completionTime: { $divide: [{ $subtract: ["$statusUpdatedAt", { $dateFromString: { dateString: "$employee.assignedAt" } }] }, 1000 * 3600 * 24] } } },
      { $group: { _id: null, avgCompletionTime: { $avg: "$completionTime" } } }
    ]).toArray();

    const avgCompletionTime = completionTimesAgg.length > 0 && completionTimesAgg[0].avgCompletionTime
      ? completionTimesAgg[0].avgCompletionTime.toFixed(1)
      : "0";

    // FIXED LIST FETCH – aggregation with explicit subtasks projection
    const skip = (page - 1) * limit;

    const tasks = await db.collection("tasks").aggregate([
      { $match: query },
      {
        $project: {
          name: 1,
          desc: 1,
          priority: 1,
          status: 1,
          startDate: 1,
          dueDate: 1,
          estimatedHours: 1,
          actualHours: 1,
          createdAt: 1,
          updatedAt: 1,
          employee: 1,
          by: 1,
          remark: 1,
          remarkUpdatedAt: 1,
          attachments: 1,
          img: 1,
          subtasks: 1,                   
          statusUpdatedAt: 1,
          reopenedAt: 1,
          blockedReason: 1,
          blockedBy: 1,
          blockedResponsible: 1
        }
      },
      { $sort: { _id: -1 } },
      { $skip: skip },
      { $limit: limit }
    ]).toArray();
    

    const tasksWithProgress = tasks.map(task => ({
      ...task,
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : null,
      subtaskProgress: task.subtasks?.length
        ? Math.round((task.subtasks.filter((s: any) => s.completed).length / task.subtasks.length) * 100)
        : 0,
      "employee.name": task.employee?.name || "Unassigned",
      "employee.assignedAt": task.employee?.assignedAt || null,
      "by.employeeName": task.by?.employeeName || "System"
    }));

    return NextResponse.json({
      tasks: tasksWithProgress,
      totalCount,
      totalPages: Math.ceil(totalCount / limit),
      currentPage: page,
      stats: {
        total: totalCount,
        pending: statusCounts.PENDING || 0,
        progress: statusCounts.PROGRESS || 0,
        review: statusCounts.REVIEW || 0,
        done: statusCounts.DONE || 0,
        overdue: statusCounts.OVERDUE || 0,
        delayedTasks: delayedCount,
        delayedPercentage,
        reopenedCount,
        monthlyCompleted,
        avgCompletionTime
      }
    });
  } catch (error: any) {
    console.error("GET /api/tasks error:", error);
    return NextResponse.json({ error: "Failed to fetch tasks", details: error.message }, { status: 500 });
  }
}
//HANDLE POST REQUEST
export async function POST(request: NextRequest) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const tasksCollection = db.collection("tasks");
    const employeesCollection = db.collection("employees");

    const body = await request.json();

    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    if (!body.desc?.trim()) {
      return NextResponse.json({ error: "Description is required" }, { status: 400 });
    }

    const createdAt = new Date();

    // ────────────────────────────────────────────────
    // Fetch assigned-to employee
    // ────────────────────────────────────────────────
    let assignedToData = null;

    if (body.employee?.id) {
      if (!ObjectId.isValid(body.employee.id)) {
        console.error(`Invalid assigned employee ID format: ${body.employee.id}`);
        return NextResponse.json({ error: "Invalid assigned employee ID format" }, { status: 400 });
      }

      // Fetch more fields to handle nested structure
      const employee = await employeesCollection.findOne(
        { _id: new ObjectId(body.employee.id) },
        { projection: { name: 1, email: 1, basicField: 1 } }  // ← include basicField
      );

      if (!employee) {
        console.error(`Assigned employee not found for ID: ${body.employee.id}`);
        return NextResponse.json({ error: "Assigned employee not found" }, { status: 404 });
      }

      // Handle both possible structures: top-level email OR nested basicField.email
      let email = employee.email || employee.basicField?.email || "";
      email = String(email).trim();

      if (!email) {
        console.error(
          `Assigned employee has missing or invalid email in DB`,
          { 
            employeeId: body.employee.id,
            topLevelEmail: employee.email,
            basicFieldEmail: employee.basicField?.email,
            fullEmployeeDoc: employee 
          }
        );
        return NextResponse.json(
          { error: "Assigned employee email is missing or invalid in database" },
          { status: 400 }
        );
      }

      assignedToData = {
        id: body.employee.id,
        name: String(
          employee.name || 
          employee.basicField?.name || 
          body.employee.name || 
          "Unknown"
        ).trim(),
        email,
        assignedAt: new Date().toISOString(),
      };

      console.log("Assigned employee successfully loaded:", assignedToData);
    }

    // ────────────────────────────────────────────────
    // Build new task
    // ────────────────────────────────────────────────
    const newTask = {
      name: body.name.trim(),
      desc: body.desc.trim(),
      priority: body.priority || "MEDIUM",
      status: body.status || "PENDING",
      startDate: body.startDate ? new Date(body.startDate) : null,
      dueDate: body.dueDate ? toUTC(body.dueDate) : null, 
      estimatedHours: body.estimatedHours ? Number(body.estimatedHours) : null,
      actualHours: null,
      subtasks: Array.isArray(body.subtasks) ? body.subtasks : [],
      createdAt,
      
      by: {
        employeeId: body.by?.employeeId || "system",
        employeeName: body.by?.employeeName || "System",
        employeeEmail: body.by?.employeeEmail?.trim() || "",
      },
      employee: assignedToData,
      preReminder_0900SentAt: null,
      preReminder_2100SentAt: null,
      img: body.img || null,
      attachments: Array.isArray(body.attachments) ? body.attachments : [],
      remark: body.remark || [],
      remarkUpdatedAt: body.remarkUpdatedAt || [],
    };

    const result = await tasksCollection.insertOne(newTask);
    const taskId = result.insertedId.toString();

    // Send assignment email to ASSIGNED-TO employee
    if (assignedToData?.email) {
      try {
        const emailHtml = generateNewTaskEmail({
          taskName: newTask.name,
          description: newTask.desc,
          deadline: newTask.dueDate ? newTask.dueDate.toISOString() : null,
          assignedBy: newTask.by?.employeeName || "System",
          priority: newTask.priority,
          taskUrl: `https://admin.yastudy.com/leadSystem/mytask/${taskId}`,
        });

        await sendEmail({
          to: assignedToData.email,
          from: process.env.TASK_SENDER_EMAIL || "noreply@yastudy.com",
          subject: `New Task Assigned: ${newTask.name}`,
          html: emailHtml,
        });

        console.log(`Assignment email sent to: ${assignedToData.email}`);
      } catch (err) {
        console.error("Failed to send assignment email:", err);
      }
    }

    if (body.subtasks) {
  newTask.subtasks = body.subtasks.map((st: any) => ({
  ...st,
  _id: new ObjectId().toString(),
  dueDate: st.dueDate ? new Date(st.dueDate) : null,
  assignedTo: st.assignedTo || null,
  status: st.status || "PENDING",
  completed: st.completed ?? false,
}));
  
}

    // Socket notification to ASSIGNED-TO employee
    if (assignedToData?.id) {
      try {
        await axios.post(`${SOCKET_URL}/emit-task-event`, {
          event: "taskAssigned",
          room: assignedToData.id,
          data: {
            taskId,
            name: newTask.name,
            assignedBy: newTask.by.employeeName,
            dueDate: newTask.dueDate?.toISOString(),
            message: `New task assigned: ${newTask.name}`,
          },
        });
        console.log(`Socket event emitted to room: ${assignedToData.id}`);
      } catch (err) {
        console.error("Socket emit failed:", err);
      }
    }

    return NextResponse.json(
      { message: "Task created successfully", id: taskId },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("POST /tasks error:", error);
    return NextResponse.json({ error: "Failed to create task" }, { status: 500 });
  }
}



// HANDLE PUT REQUEST
export async function PUT(request: NextRequest) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("tasks");

    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid or missing ID" }, { status: 400 });
    }

    const body = await request.json();

    if (!body || Object.keys(body).length === 0) {
      return NextResponse.json({ error: "No update data provided" }, { status: 400 });
    }

    const currentTask = await collection.findOne({ _id: new ObjectId(id) });
    if (!currentTask) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
if (
      currentTask.status === "OVERDUE" &&
      body.status !== undefined &&
      body.status !== currentTask.status
    ) {
      return NextResponse.json(
        {
          error: "Cannot change status of an overdue task",
          message: "This task is overdue. Status is locked.",
        },
        { status: 403 }
      );
    }
//overdue locked status
const lockedStatuses = ["OVERDUE", "BLOCKED"];

    if (
      lockedStatuses.includes(currentTask.status) &&
      body.status !== undefined &&
      body.status !== currentTask.status
    ) {
      return NextResponse.json(
        {
          error: `Cannot change status of a ${currentTask.status.toLowerCase()} task`,
          message: `This task is ${currentTask.status}. Status is locked until resolved.`,
        },
        { status: 403 }
      );
    }

    const now = new Date();

    // ── Prepare MongoDB update operators ──
    const updateOps: any = {
      $set: {
        updatedAt: now,
      },
    };

    // Standard fields (unchanged)
    if (body.name?.trim()) updateOps.$set.name = body.name.trim();
    if (body.desc?.trim()) updateOps.$set.desc = body.desc.trim();
    if (body.priority !== undefined) updateOps.$set.priority = body.priority;

    // ── STATUS CHANGE ───────────────────────────────────────────────────
    if (body.status !== undefined) {
      updateOps.$set.status = body.status;
      updateOps.$set.statusUpdatedAt = now;

      if (body.status === "DONE") {
        updateOps.$set.actualHours = body.actualHours ? Number(body.actualHours) : null;
        updateOps.$set.completedAt = now;
        // Preserve or set reminder sent flags (if you want to keep history)
        updateOps.$set.preReminder_0900SentAt = currentTask.preReminder_0900SentAt || now;
        updateOps.$set.preReminder_2100SentAt = currentTask.preReminder_2100SentAt || now;
      }

      // ── BLOCKED STATUS SPECIAL HANDLING ───────────────────────────────
      if (body.status === "BLOCKED") {
        // These fields come from BlockTaskModal → handleBlockTask
        if (body.blockedReason) {
          updateOps.$set.blockedReason = body.blockedReason.trim();
        } else {
          // Optional: you can make reason required here
          // return NextResponse.json({ error: "Blocked reason is required" }, { status: 400 });
        }

        if (body.blockedBy) {
          updateOps.$set.blockedBy = body.blockedBy;
        }

        if (body.blockedResponsible) {
          updateOps.$set.blockedResponsible = body.blockedResponsible;
        }

        // Optional: reset reopen fields if previously reopened
        updateOps.$set.reopenedAt = null;
        updateOps.$set.reopenReason = null;
      }



      // ── REOPEN LOGIC (DONE → PENDING) ─────────────────────────────────
      if (body.status === "PENDING" && currentTask.status === "DONE") {
        updateOps.$set.reopenedAt = now;
        updateOps.$set.reopenReason = body.reopenReason?.trim() || null;

        // Reset completion + overdue flags
        updateOps.$set.completedAt = null;
        updateOps.$set.actualHours = null;

        // ── IMPORTANT: Prevent immediate re-overdue after reopen ────────
        // This is the key line that stops the cron from marking it OVERDUE instantly
        updateOps.$set.overdueMarkedAt = null;

        // Optional: also reset reminders if reopen means new lifecycle
        updateOps.$set.preReminder_0900SentAt = null;
        updateOps.$set.preReminder_2100SentAt = null;

        // Optional extra protection (uncomment if needed):
        // updateOps.$set.graceOverdueUntil = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24h grace
      }
    }
    // ── START DATE ──────────────────────────────────────────────────────
    if (body.startDate !== undefined) {
      updateOps.$set.startDate = body.startDate ? new Date(body.startDate) : null;
    }

    // ── DUE DATE CHANGE + HISTORY ───────────────────────────────────────
    let deadlineChanged = false;
    if (body.dueDate !== undefined) {
      const newDueDate = body.dueDate ? toUTC(body.dueDate) : null;
      const oldDueDate = currentTask.dueDate ? new Date(currentTask.dueDate) : null;

      const datesDiffer =
      (!oldDueDate && newDueDate) ||
      (oldDueDate && newDueDate && oldDueDate.getTime() !== newDueDate.getTime());

      if (datesDiffer) {
        updateOps.$set.dueDate = newDueDate;
        updateOps.$set.preReminder_0900SentAt = null;
        updateOps.$set.preReminder_2100SentAt = null;
        // Reset overdue flag when due date changes (clean slate)
        updateOps.$set.overdueMarkedAt = null; // reset overdue

        deadlineChanged = true;

        const changeEntry = {
          oldDate: currentTask.dueDate ? currentTask.dueDate.toISOString().split("T")[0] : null,
          newDate: newDueDate ? newDueDate.toISOString().split("T")[0] : null,
          reason: body.deadlineChangeReason?.trim() || "No reason provided",
          changedBy: body.changedBy || "System",
          changedAt: now.toISOString(),
          notifiedAssignor: !!body.notifyAssignor,
        };

        updateOps.$push = updateOps.$push || {};
        updateOps.$push.deadlineChanges = changeEntry;
      }
    }

    // ── OTHER FIELDS ────────────────────────────────────────
    if (body.estimatedHours !== undefined) {
      updateOps.$set.estimatedHours = body.estimatedHours ? Number(body.estimatedHours) : null;
    }
    if (body.actualHours !== undefined) {
      updateOps.$set.actualHours = body.actualHours ? Number(body.actualHours) : null;
    }
    if (body.img !== undefined) updateOps.$set.img = body.img;

    if (body.remark !== undefined) {
      updateOps.$set.remark = body.remark;
    }
    if (body.remarkUpdatedAt !== undefined) {
      updateOps.$set.remarkUpdatedAt = body.remarkUpdatedAt;
    }

    // ── ATTACHMENTS (multiple files) ────────────────────────────────
if (body.attachments !== undefined) {
  if (!Array.isArray(body.attachments)) {
    return NextResponse.json(
      { error: "attachments must be an array of strings" },
      { status: 400 }
    );
  }
  updateOps.$set.attachments = body.attachments;
}

    if (body.employee !== undefined) {
      updateOps.$set.employee = body.employee
        ? { ...body.employee, assignedAt: body.employee.assignedAt || now.toISOString() }
        : null;
    }

    if (body.subtasks !== undefined) {
  if (!Array.isArray(body.subtasks)) {
    return NextResponse.json(
      { error: "subtasks must be an array" },
      { status: 400 }
    );
  }

  updateOps.$set.subtasks = body.subtasks.map((st: any) => ({
    ...st,
    dueDate: st.dueDate ? new Date(st.dueDate) : null,
    assignedTo: st.assignedTo || null,
    status: st.status || "PENDING",
    completed: st.completed ?? false,
    _id: st._id || new ObjectId().toString(),
  }));
}

    // ── SKIP UPDATE IF NOTHING CHANGED (except updatedAt) ──────────────
    if (Object.keys(updateOps.$set || {}).length <= 1 && !updateOps.$push) {
      return NextResponse.json({ message: "No changes to apply" }, { status: 200 });
    }

    // Execute update
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      updateOps
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const updatedTask = await collection.findOne({ _id: new ObjectId(id) });

    // ── NOTIFICATIONS (unchanged, but added blocked event) ──────────────
    const employeeId = updatedTask?.employee?.id;
    if (employeeId) {
      try {
         // Priority changed
        if (body.priority !== undefined && body.priority !== currentTask.priority) {
          await axios.post(`${SOCKET_URL}/emit-task-event`, {
            event: "priorityChanged",
            room: employeeId,
            data: {
              taskId: id,
              oldPriority: currentTask.priority,
              newPriority: body.priority,
              name: updatedTask.name,
              message: `Priority changed to ${body.priority} for task: ${updatedTask.name}`,
            },
          });
        }

        // New remark/comment
        if (body.remark !== undefined && body.remark.length > (currentTask.remark?.length || 0)) {
          const newComment = body.remark[body.remark.length - 1];
          await axios.post(`${SOCKET_URL}/emit-task-event`, {
            event: "newComment",
            room: employeeId,
            data: {
              taskId: id,
              comment: newComment,
              name: updatedTask.name,
              message: `New comment added to task: ${updatedTask.name}`,
            },
          });
        }

        // Task reopened
        if (body.status === "PENDING" && currentTask.status === "DONE") {
          await axios.post(`${SOCKET_URL}/emit-task-event`, {
            event: "taskReopened",
            room: employeeId,
            data: {
              taskId: id,
              name: updatedTask.name,
              reason: body.reopenReason || "No reason provided",
              message: `Task reopened: ${updatedTask.name}`,
            },
          });
        }

        // NEW: Blocked event
        if (body.status === "BLOCKED") {
          await axios.post(`${SOCKET_URL}/emit-task-event`, {
            event: "taskBlocked",
            room: employeeId,
            data: {
              taskId: id,
              name: updatedTask.name,
              reason: body.blockedReason || "No reason provided",
              responsible: body.blockedResponsible ? "Assigned" : "None",
              message: `Task blocked: ${updatedTask.name} - ${body.blockedReason || "No reason"}`,
            },
          });
          
          if (body.notifyAssignor && updatedTask.by?.employeeEmail) {
            // await sendEmail(...)  // ← add if needed
          }
        }

        // General update
        await axios.post(`${SOCKET_URL}/emit-task-event`, {
          event: "task-updated",
          room: employeeId,
          data: updatedTask,
        });
      } catch (err) {
        console.error("Notification emit failed:", err);
      }
    }
    return NextResponse.json({ message: "Task updated successfully", task: updatedTask });
  } catch (error: any) {
    console.error("PUT /tasks error:", error);
    return NextResponse.json({ error: "Failed to update task" }, { status: 500 });
  }
}
//HANDLE DELETE REQUEST
export async function DELETE(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  const client = await clientPromise;
  const db = client.db("mydatabase");
  const collection = db.collection("tasks");

  if (!id || !ObjectId.isValid(id)) {
    return NextResponse.json(
      { error: "Invalid or missing ID" },
      { status: 400 },
    );
  }

  try {
    // Find the task before deleting it
    const taskToDelete = await collection.findOne({ _id: new ObjectId(id) });

    const result = await collection.deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: "No task found with that ID" },
        { status: 404 },
      );
    }

    // Emit Socket.IO event after successfully deleting the task
    const io = global._io; // Access the Socket.IO instance
    if (io) {
      io.emit("taskDeleted", taskToDelete); // Emit the 'taskDeleted' event globally
      //io.to(taskToDelete.employee.id).emit("taskDeleted", { taskId: id }); //Emit to a specific employee
    }

    return NextResponse.json({ message: "task deleted successfully" });
  } catch (error) {
    console.error("Failed to delete task:", error);
    return NextResponse.json(
      { error: "Failed to delete task" },
      { status: 500 },
    );
  }

  
}
