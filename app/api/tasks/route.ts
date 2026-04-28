import { NextRequest, NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";
import axios from "axios";
import { sendEmail } from "@/app/lib/ses";
import { generateNewTaskEmail } from "@/app/email/new-task-notification";
import jwt from "jsonwebtoken";

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000";
const JWT_SECRET = process.env.JWT_SECRET;

function toUTC(dateStr: string | null) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0));
}

// ─── GET ──────────────────────────────────────────────────────────────────────
export async function GET(request: NextRequest) {
  try {
    // ── Auth ────────────────────────────────────────────────────────────────
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    let payload: any;
    try { payload = jwt.verify(token, JWT_SECRET); }
    catch { return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 }); }

    const userId = payload.id;
    if (!userId || !ObjectId.isValid(userId))
      return NextResponse.json({ error: "Invalid user ID" }, { status: 401 });

    const client  = await clientPromise;
    const db      = client.db("mydatabase");
    const isAdmin = !!(await db.collection("admins").findOne({ _id: new ObjectId(userId) }));

    const url             = new URL(request.url);
    const id              = url.searchParams.get("id");
    const employeeIdParam = url.searchParams.get("employeeId");  // "assigned to" filter
    const createdByParam  = url.searchParams.get("createdBy");   // "created by" filter
    const status          = url.searchParams.get("status");
    const priority        = url.searchParams.get("priority");
    const search          = url.searchParams.get("search");
    const dueDateParam    = url.searchParams.get("dueDate");
    const startDate       = url.searchParams.get("startDate");
    const endDate         = url.searchParams.get("endDate");
    const page            = parseInt(url.searchParams.get("page")  || "1",  10);
    const limit           = parseInt(url.searchParams.get("limit") || "10", 10);

    // ── Single task ──────────────────────────────────────────────────────────
    if (id) {
      if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
      const task = await db.collection("tasks").findOne({ _id: new ObjectId(id) });
      if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

      // FIX: access granted if admin OR main assignee OR creator OR subtask assignee
      if (!isAdmin) {
        const allowed =
          task.employee?.id    === userId ||
          task.by?.employeeId  === userId ||
          (task.subtasks || []).some((st: any) => st?.assignedTo?.id === userId);
        if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const progress = task.subtasks?.length
        ? Math.round((task.subtasks.filter((s: any) => s.completed === true).length / task.subtasks.length) * 100)
        : 0;

      return NextResponse.json({
        ...task,
        dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : null,
        subtaskProgress: progress,
      });
    }

    // ── List ─────────────────────────────────────────────────────────────────
    const query: any = {};

    if (!isAdmin) {
      // ── Non-admin ──────────────────────────────────────────────────────────
      // They can only see tasks where they are assignee, creator, or subtask assignee.
      // The employeeId/createdBy params can only refer to themselves — enforce this.
      if (employeeIdParam && employeeIdParam !== userId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      if (createdByParam && createdByParam !== userId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      if (employeeIdParam) {
        // "Assigned to Me" tab: show tasks where the employee is the main assignee OR has a subtask
        query.$or = [
          { "employee.id":            userId },
          { "subtasks.assignedTo.id": userId },  // FIX: subtask assignee visibility
        ];
      } else if (createdByParam) {
        // "Created by Me" tab
        query["by.employeeId"] = userId;
      } else {
        // Fallback: all tasks they're involved in
        query.$or = [
          { "employee.id":            userId },
          { "by.employeeId":          userId },
          { "subtasks.assignedTo.id": userId },
        ];
      }
    } else {
      // ── Admin ──────────────────────────────────────────────────────────────
      if (employeeIdParam) {
        // "Assigned to <employee>" tab
        // Admin sees tasks where the employee is the main assignee OR has a subtask
        query.$or = [
          { "employee.id":            employeeIdParam },
          { "subtasks.assignedTo.id": employeeIdParam },
        ];
      } else if (createdByParam) {
        // "Created by <employee>" tab
        query["by.employeeId"] = createdByParam;
      }
      // If neither param → admin sees ALL tasks (no filter — this is the "All Employees" view)
    }

    // ── Shared filters ───────────────────────────────────────────────────────
    if (status)   query.status   = status;
    if (priority) query.priority = priority;

    // Handle dueDate as upper bound (existing)
    if (dueDateParam) {
      const maxDate = new Date(dueDateParam);
      maxDate.setUTCHours(23, 59, 59, 999);
      query.dueDate = { ...(query.dueDate || {}), $lte: maxDate };
    }

    // ── DATE RANGE FILTER ON assignedAt (handles string format) ────────
    if (startDate || endDate) {
      const and: any[] = [];
      if (startDate) and.push({ "employee.assignedAt": { $gte: new Date(`${startDate}T00:00:00.000Z`) } });
      if (endDate)   and.push({ "employee.assignedAt": { $lte: new Date(`${endDate}T23:59:59.999Z`)  } });
      if (and.length) query.$and = and;
    }

    if (search) {
      const searchOr = [
        { name:              { $regex: search, $options: "i" } },
        { "employee.name":   { $regex: search, $options: "i" } },
        { "by.employeeName": { $regex: search, $options: "i" } },
      ];
      if (query.$or) {
        // Combine existing $or with search using $and
        query.$and = [...(query.$and || []), { $or: query.$or }, { $or: searchOr }];
        delete query.$or;
      } else {
        query.$or = searchOr;
      }
    }

    // ── Counts & stats ───────────────────────────────────────────────────────
const [statusCountsAgg, totalCount] = await Promise.all([
  db.collection("tasks").aggregate([
    { $match: query },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]).toArray(),
  db.collection("tasks").countDocuments(query),
]);

const statusCounts: Record<string, number> = { 
  PENDING: 0, PROGRESS: 0, REVIEW: 0, BLOCKED: 0, DONE: 0, OVERDUE: 0 
};
statusCountsAgg.forEach(item => {
  statusCounts[item._id] = item.count;
});

// ── CORRECT Delayed Calculation ──────────────────────────────────────────
const now = new Date();

// Create a copy of query WITHOUT the status filter for delayed calculation
const delayedBaseQuery = { ...query };
if (delayedBaseQuery.status) delete delayedBaseQuery.status;
delete delayedBaseQuery.status;        // ← Important: Remove status filter
let delayedQuery: any;
if (delayedBaseQuery.$or) {
  // Combine existing visibility $or with delayed condition using $and
  delayedQuery = {
    ...delayedBaseQuery,
    $and: [
      delayedBaseQuery.$or ? { $or: delayedBaseQuery.$or } : {},
      {
        $or: [
          { status: "OVERDUE" },
          { status: "BLOCKED" }
        ]
      }
    ]
  };
  delete delayedQuery.$or;   // clean up
} else {
  delayedQuery = {
    ...delayedBaseQuery,
    $or: [
      { status: "OVERDUE" },
      { status: "BLOCKED" }
    ]
  };
}

const [delayedCount, reopenedCount] = await Promise.all([
  db.collection("tasks").countDocuments(delayedQuery),
  db.collection("tasks").countDocuments({ 
    ...query, 
    reopenedAt: { $exists: true, $ne: null } 
  }),
]);

let delayedPercentage = "0.0";
if (totalCount > 0) {
  const percentage = (delayedCount / totalCount) * 100;
  delayedPercentage = Math.min(Math.max(percentage, 0), 100).toFixed(1);
}

    const monthlyCompletedAgg = await db.collection("tasks").aggregate([
      { $match: { ...query, status:"DONE", statusUpdatedAt:{ $exists:true, $type:"date" } } },
      { $group: { _id: { $dateToString:{ format:"%Y-%m", date:"$statusUpdatedAt" } }, count:{ $sum:1 } } },
      { $sort: { _id: 1 } },
    ]).toArray();
    const monthlyCompleted: Record<string,number> = {};
    monthlyCompletedAgg.forEach(item => { monthlyCompleted[item._id] = item.count; });

    const completionAgg = await db.collection("tasks").aggregate([
      { $match: { ...query, status:"DONE", "employee.assignedAt":{ $exists:true }, statusUpdatedAt:{ $exists:true, $type:"date" } } },
      { $project: { completionTime: { $divide:[{ $subtract:["$statusUpdatedAt",{ $dateFromString:{ dateString:"$employee.assignedAt" } }] }, 1000*3600*24] } } },
      { $group: { _id:null, avgCompletionTime:{ $avg:"$completionTime" } } },
    ]).toArray();
    const avgCompletionTime = completionAgg[0]?.avgCompletionTime?.toFixed(1) ?? "0";

    // ── Paginated task list ──────────────────────────────────────────────────
    const skip  = (page - 1) * limit;
    const tasks = await db.collection("tasks").aggregate([
      { $match: query },
      {
        $project: {
          name:1, desc:1, priority:1, status:1, startDate:1, dueDate:1,
          estimatedHours:1, actualHours:1, createdAt:1, updatedAt:1,
          employee:1, by:1, remark:1, remarkUpdatedAt:1, attachments:1, img:1,
          subtasks:1, statusUpdatedAt:1, reopenedAt:1,
          blockedReason:1, blockedBy:1, blockedResponsible:1, reopenReason:1,
        },
      },
      { $sort: { _id: -1 } },
      { $skip: skip },
      { $limit: limit },
    ]).toArray();

    const tasksWithProgress = tasks.map(task => ({
      ...task,
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : null,
      subtaskProgress: task.subtasks?.length
        ? Math.round((task.subtasks.filter((s: any) => s.completed).length / task.subtasks.length) * 100)
        : 0,
    }));

    return NextResponse.json({
      tasks:      tasksWithProgress,
      totalCount,
      totalPages: Math.ceil(totalCount / limit),
      currentPage: page,
      stats: {
        total:            totalCount,
        pending:          statusCounts.PENDING  || 0,
        progress:         statusCounts.PROGRESS || 0,
        review:           statusCounts.REVIEW   || 0,
        done:             statusCounts.DONE     || 0,
        overdue:          statusCounts.OVERDUE  || 0,
        blocked:          statusCounts.BLOCKED  || 0,
        delayedTasks:     delayedCount,
        delayedPercentage,
        reopenedCount,
        monthlyCompleted,
        avgCompletionTime,
      },
    });
  } catch (error: any) {
    console.error("GET /api/tasks error:", error);
    return NextResponse.json({ error: "Failed to fetch tasks", details: error.message }, { status: 500 });
  }
}

// ─── POST ─────────────────────────────────────────────────────────────────────
export async function POST(request: NextRequest) {
  try {
    const client = await clientPromise;
    const db     = client.db("mydatabase");
    const body   = await request.json();

    if (!body.name?.trim())  return NextResponse.json({ error: "Name is required" },        { status: 400 });
    if (!body.desc?.trim())  return NextResponse.json({ error: "Description is required" }, { status: 400 });

    const createdAt = new Date();
    let assignedToData: any = null;

    if (body.employee?.id) {
      if (!ObjectId.isValid(body.employee.id))
        return NextResponse.json({ error: "Invalid employee ID" }, { status: 400 });

      const employee = await db.collection("employees").findOne(
        { _id: new ObjectId(body.employee.id) },
        { projection: { name:1, email:1, basicField:1 } }
      );
      if (!employee)
        return NextResponse.json({ error: "Assigned employee not found" }, { status: 404 });

      const email = String(employee.email || employee.basicField?.email || "").trim();
      if (!email)
        return NextResponse.json({ error: "Assigned employee email missing in DB" }, { status: 400 });

      assignedToData = {
        id:         body.employee.id,
        name:       String(employee.name || employee.basicField?.name || body.employee.name || "Unknown").trim(),
        email,
        assignedAt: new Date().toISOString(),
      };
    }

    // Process subtasks: each subtask can have assignedTo { id, name } and dueDate
    const processedSubtasks = Array.isArray(body.subtasks)
      ? body.subtasks.map((st: any) => ({
          ...st,
          _id:        st._id || new ObjectId().toString(),
          dueDate:    st.dueDate ? toUTC(st.dueDate) : null,
          assignedTo: st.assignedTo || null,   // { id, name }
          status:     st.status    || "PENDING",
          completed:  st.completed ?? false,
        }))
      : [];

    const newTask = {
      name:          body.name.trim(),
      desc:          body.desc.trim(),
      priority:      body.priority || "MEDIUM",
      status:        body.status   || "PENDING",
      startDate:     body.startDate ? new Date(body.startDate) : null,
      dueDate:       body.dueDate  ? toUTC(body.dueDate)  : null,
      estimatedHours: body.estimatedHours ? Number(body.estimatedHours) : null,
      actualHours:   null,
      subtasks:      processedSubtasks,
      createdAt,
      by: {
        employeeId:    body.by?.employeeId   || "Admin",
        employeeName:  body.by?.employeeName || "Admin",
        employeeEmail: body.by?.employeeEmail?.trim() || "",
      },
      employee:              assignedToData,
      preReminder_0900SentAt: null,
      preReminder_2100SentAt: null,
      img:             body.img         || null,
      attachments:     Array.isArray(body.attachments) ? body.attachments : [],
      remark:          body.remark      || [],
      remarkUpdatedAt: body.remarkUpdatedAt || [],
    };

    const result = await db.collection("tasks").insertOne(newTask);
    const taskId = result.insertedId.toString();

    // Email to main assignee
    if (assignedToData?.email) {
      try {
        const html = generateNewTaskEmail({
          taskName:   newTask.name, description: newTask.desc,
          deadline:   newTask.dueDate ? newTask.dueDate.toISOString() : null,
          assignedBy: newTask.by?.employeeName || "System", priority: newTask.priority,
          taskUrl:    `https://admin.yastudy.com/leadSystem/taskmanage`,
        });
        await sendEmail({ to: assignedToData.email, from: process.env.TASK_SENDER_EMAIL || "noreply@yastudy.com", subject: `New Task Assigned: ${newTask.name}`, html });
      } catch (err) { console.error("Failed to send assignment email:", err); }
    }

    // Emails + socket to subtask assignees (if different from main assignee)
    for (const st of processedSubtasks) {
      if (st.assignedTo?.id && st.assignedTo.id !== assignedToData?.id) {
        try {
          const stEmp = await db.collection("employees").findOne(
            { _id: new ObjectId(st.assignedTo.id) }, { projection:{ email:1, basicField:1 } }
          );
          const stEmail = String(stEmp?.email || stEmp?.basicField?.email || "").trim();
          if (stEmail) {
            const html = generateNewTaskEmail({
              taskName:   `[Subtask] ${st.name || "Subtask"} (in: ${newTask.name})`,
              description: newTask.desc, deadline: st.dueDate ? new Date(st.dueDate).toISOString() : null,
              assignedBy: newTask.by?.employeeName || "System", priority: newTask.priority,
              taskUrl:    `https://admin.yastudy.com/leadSystem/taskmanage`,
            });
            await sendEmail({ to: stEmail, from: process.env.TASK_SENDER_EMAIL || "noreply@yastudy.com", subject: `New Subtask Assigned: ${st.name || "Subtask"}`, html });
          }
        } catch (err) { console.error("Subtask email failed:", err); }

        try {
          await axios.post(`${SOCKET_URL}/emit-task-event`, {
            event: "taskAssigned", room: st.assignedTo.id,
            data: { taskId, name: `Subtask: ${st.name}`, assignedBy: newTask.by.employeeName, message: "New subtask assigned to you" },
          });
        } catch (err) { console.error("Subtask socket failed:", err); }
      }
    }

    // Socket to main assignee
    if (assignedToData?.id) {
      try {
        await axios.post(`${SOCKET_URL}/emit-task-event`, {
          event: "taskAssigned", room: assignedToData.id,
          data: { taskId, name: newTask.name, assignedBy: newTask.by.employeeName, dueDate: newTask.dueDate?.toISOString(), message: `New task assigned: ${newTask.name}` },
        });
      } catch (err) { console.error("Socket emit failed:", err); }
    }

    return NextResponse.json({ message: "Task created successfully", id: taskId }, { status: 201 });
  } catch (error: any) {
    console.error("POST /tasks error:", error);
    return NextResponse.json({ error: "Failed to create task" }, { status: 500 });
  }
}

// ─── PUT ──────────────────────────────────────────────────────────────────────
export async function PUT(request: NextRequest) {
  try {
    const client     = await clientPromise;
    const db         = client.db("mydatabase");
    const collection = db.collection("tasks");
    const url        = new URL(request.url);
    const id         = url.searchParams.get("id");

    if (!id || !ObjectId.isValid(id))
      return NextResponse.json({ error: "Invalid or missing ID" }, { status: 400 });

    const body = await request.json();
    if (!body || Object.keys(body).length === 0)
      return NextResponse.json({ error: "No update data provided" }, { status: 400 });

    const currentTask = await collection.findOne({ _id: new ObjectId(id) });
    if (!currentTask)
      return NextResponse.json({ error: "Task not found" }, { status: 404 });

    // Status lock
    if (
      ["OVERDUE","BLOCKED"].includes(currentTask.status) &&
      body.status !== undefined && body.status !== currentTask.status
    ) {
      return NextResponse.json({
        error:   `Cannot change status of a ${currentTask.status.toLowerCase()} task`,
        message: `This task is ${currentTask.status}. Status is locked.`,
      }, { status: 403 });
    }

    const now = new Date();
    const updateOps: any = { $set: { updatedAt: now } };

    if (body.name?.trim())        updateOps.$set.name     = body.name.trim();
    if (body.desc?.trim())        updateOps.$set.desc     = body.desc.trim();
    if (body.priority !== undefined) updateOps.$set.priority = body.priority;

    if (body.status !== undefined) {
      updateOps.$set.status          = body.status;
      updateOps.$set.statusUpdatedAt = now;

      if (body.status === "DONE") {
        updateOps.$set.actualHours  = body.actualHours ? Number(body.actualHours) : null;
        updateOps.$set.completedAt  = now;
        updateOps.$set.preReminder_0900SentAt = currentTask.preReminder_0900SentAt || now;
        updateOps.$set.preReminder_2100SentAt = currentTask.preReminder_2100SentAt || now;
      }
      if (body.status === "BLOCKED") {
        if (body.blockedReason)      updateOps.$set.blockedReason      = body.blockedReason.trim();
        if (body.blockedBy)          updateOps.$set.blockedBy          = body.blockedBy;
        if (body.blockedResponsible) updateOps.$set.blockedResponsible = body.blockedResponsible;
        updateOps.$set.reopenedAt   = null;
        updateOps.$set.reopenReason = null;
      }
      if (body.status === "PENDING" && currentTask.status === "DONE") {
        updateOps.$set.reopenedAt             = now;
        updateOps.$set.reopenReason           = body.reopenReason?.trim() || null;
        updateOps.$set.completedAt            = null;
        updateOps.$set.actualHours            = null;
        updateOps.$set.overdueMarkedAt        = null;
        updateOps.$set.preReminder_0900SentAt = null;
        updateOps.$set.preReminder_2100SentAt = null;
      }
    }

    if (body.startDate !== undefined)
      updateOps.$set.startDate = body.startDate ? new Date(body.startDate) : null;

    if (body.dueDate !== undefined) {
      const newDue = body.dueDate ? toUTC(body.dueDate) : null;
      const oldDue = currentTask.dueDate ? new Date(currentTask.dueDate) : null;
      const differs = (!oldDue && newDue) || (oldDue && newDue && oldDue.getTime() !== newDue.getTime());
      if (differs) {
        updateOps.$set.dueDate                = newDue;
        updateOps.$set.preReminder_0900SentAt = null;
        updateOps.$set.preReminder_2100SentAt = null;
        updateOps.$set.overdueMarkedAt        = null;
        const entry = {
          oldDate:   currentTask.dueDate ? new Date(currentTask.dueDate).toISOString().split("T")[0] : null,
          newDate:   newDue ? newDue.toISOString().split("T")[0] : null,
          reason:    body.deadlineChangeReason?.trim() || "No reason provided",
          changedBy: body.changedBy || "System",
          changedAt: now.toISOString(),
          notifiedAssignor: !!body.notifyAssignor,
        };
        updateOps.$push = updateOps.$push || {};
        updateOps.$push.deadlineChanges = entry;
      }
    }

    if (body.estimatedHours !== undefined)
      updateOps.$set.estimatedHours = body.estimatedHours ? Number(body.estimatedHours) : null;
    if (body.actualHours !== undefined)
      updateOps.$set.actualHours = body.actualHours ? Number(body.actualHours) : null;
    if (body.img !== undefined) updateOps.$set.img = body.img;
    if (body.remark        !== undefined) updateOps.$set.remark         = body.remark;
    if (body.remarkUpdatedAt !== undefined) updateOps.$set.remarkUpdatedAt = body.remarkUpdatedAt;

    if (body.attachments !== undefined) {
      if (!Array.isArray(body.attachments))
        return NextResponse.json({ error: "attachments must be an array" }, { status: 400 });
      updateOps.$set.attachments = body.attachments;
    }

   if (body.employee !== undefined) {
  updateOps.$set.employee = body.employee
    ? { 
        ...body.employee, 
        assignedAt: body.employee.assignedAt || now.toISOString() 
      }
    : null;

  // ✅ Update Assigned By (NEW)
  if (body.by) {
    updateOps.$set.by = {
      employeeId: body.by.employeeId || "Admin",
      employeeName: body.by.employeeName || "Admin",
      employeeEmail: body.by.employeeEmail || ""
    };
  }
}

    if (body.subtasks !== undefined) {
      if (!Array.isArray(body.subtasks))
        return NextResponse.json({ error: "subtasks must be an array" }, { status: 400 });

      updateOps.$set.subtasks = body.subtasks.map((st: any) => ({
        ...st,
        _id:        st._id || new ObjectId().toString(),
        dueDate:    st.dueDate ? (st.dueDate instanceof Date ? st.dueDate : toUTC(st.dueDate)) : null,
        assignedTo: st.assignedTo || null,
        status:     st.status    || "PENDING",
        completed:  st.completed ?? false,
      }));

      // Notify newly-added subtask assignees
      const prevIds = new Set((currentTask.subtasks || []).map((s: any) => s.assignedTo?.id).filter(Boolean));
      const newIds  = new Set(body.subtasks.map((s: any) => s.assignedTo?.id).filter(Boolean));
      const added   = [...newIds].filter((i: any) => !prevIds.has(i));
      for (const aid of added) {
        if (aid === currentTask.employee?.id) continue;
        try {
          await axios.post(`${SOCKET_URL}/emit-task-event`, {
            event: "taskAssigned", room: aid,
            data: { taskId: id, name: `Subtask of: ${currentTask.name}`, message: "A subtask has been assigned to you" },
          });
        } catch { /* silent */ }
      }
    }

    if (Object.keys(updateOps.$set || {}).length <= 1 && !updateOps.$push)
      return NextResponse.json({ message: "No changes to apply" }, { status: 200 });

    const result = await collection.updateOne({ _id: new ObjectId(id) }, updateOps);
    if (result.matchedCount === 0)
      return NextResponse.json({ error: "Task not found" }, { status: 404 });

    const updatedTask = await collection.findOne({ _id: new ObjectId(id) });
    const empId       = updatedTask?.employee?.id;

    if (empId) {
      try {
        if (body.priority !== undefined && body.priority !== currentTask.priority) {
          await axios.post(`${SOCKET_URL}/emit-task-event`, { event:"priorityChanged", room:empId, data:{ taskId:id, oldPriority:currentTask.priority, newPriority:body.priority, name:updatedTask.name, message:`Priority changed to ${body.priority}` } });
        }
        if (body.remark !== undefined && body.remark.length > (currentTask.remark?.length || 0)) {
          await axios.post(`${SOCKET_URL}/emit-task-event`, { event:"newComment", room:empId, data:{ taskId:id, comment:body.remark[body.remark.length-1], name:updatedTask.name, message:`New comment on: ${updatedTask.name}` } });
        }
        if (body.status === "PENDING" && currentTask.status === "DONE") {
          await axios.post(`${SOCKET_URL}/emit-task-event`, { event:"taskReopened", room:empId, data:{ taskId:id, name:updatedTask.name, reason:body.reopenReason || "No reason", message:`Task reopened: ${updatedTask.name}` } });
        }
        if (body.status === "BLOCKED") {
          await axios.post(`${SOCKET_URL}/emit-task-event`, { event:"taskBlocked", room:empId, data:{ taskId:id, name:updatedTask.name, reason:body.blockedReason || "No reason", message:`Task blocked: ${updatedTask.name}` } });
        }
        await axios.post(`${SOCKET_URL}/emit-task-event`, { event:"task-updated", room:empId, data:updatedTask });
      } catch (err) { console.error("Notification failed:", err); }
    }

    return NextResponse.json({ message: "Task updated successfully", task: updatedTask });
  } catch (error: any) {
    console.error("PUT /tasks error:", error);
    return NextResponse.json({ error: "Failed to update task" }, { status: 500 });
  }
}

// ─── DELETE ───────────────────────────────────────────────────────────────────
export async function DELETE(request: Request) {
  const url = new URL(request.url);
  const id  = url.searchParams.get("id");

  if (!id || !ObjectId.isValid(id))
    return NextResponse.json({ error: "Invalid or missing ID" }, { status: 400 });

  try {
    const client     = await clientPromise;
    const db         = client.db("mydatabase");
    const collection = db.collection("tasks");
    const taskToDelete = await collection.findOne({ _id: new ObjectId(id) });
    const result       = await collection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0)
      return NextResponse.json({ error: "No task found with that ID" }, { status: 404 });

    const io = (global as any)._io;
    if (io) io.emit("taskDeleted", taskToDelete);

    return NextResponse.json({ message: "Task deleted successfully" });
  } catch (error) {
    console.error("Failed to delete task:", error);
    return NextResponse.json({ error: "Failed to delete task" }, { status: 500 });
  }
}
