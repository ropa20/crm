import { NextRequest, NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";
import axios from "axios";
import { sendEmail } from "@/app/lib/ses";
import { generateNewTaskEmail } from "@/app/email/new-task-notification";
import { generateOverdueTaskEmail } from "@/app/email/overdue-task-notification";
import { triggerReminderLambda } from "@/app/lib/lambda";

const SOCKET_URL  = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000";
//HANDLE GET REQUEST
export async function GET(request: NextRequest) {
  // ────────────────────────────────────────────────
  // Your existing GET handler (unchanged)
  // ────────────────────────────────────────────────
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const collection = db.collection("tasks");

    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    const employeeId = url.searchParams.get("employeeId");
    const status = url.searchParams.get("status");
    const priority = url.searchParams.get("priority");
    const search = url.searchParams.get("search");
    const dueDate = url.searchParams.get("dueDate");
    const page = parseInt(url.searchParams.get("page") || "1", 10);
    const limit = parseInt(url.searchParams.get("limit") || "10", 10);

    // Fetch by document ID
    if (id) {
      if (!ObjectId.isValid(id)) {
        return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });
      }

      const task = await collection.findOne({ _id: new ObjectId(id) });
      if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

      const progress = task.subtasks?.length
        ? Math.round(
            (task.subtasks.filter((s: any) => s.completed === true).length / task.subtasks.length) * 100
          )
        : 0;

      const formattedTask = {
        ...task,
        dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : null,
        subtaskProgress: progress,
        "employee.name": task.employee?.name || "Unassigned",
        "employee.assignedAt": task.employee?.assignedAt || null,
        "by.employeeName": task.by?.employeeName || "System",
      };

      return NextResponse.json(formattedTask);
    }

    const query: any = {};

    if (employeeId) query["employee.id"] = employeeId;
    if (status) query.status = status;
    if (priority) query.priority = priority;

    if (dueDate) {
      const maxDate = new Date(dueDate);
      maxDate.setHours(23, 59, 59, 999);
      query.dueDate = { $lte: maxDate };
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { "employee.name": { $regex: search, $options: "i" } },
        { "by.employeeName": { $regex: search, $options: "i" } },
      ];
    }

    // Get total count based on the query (filtered by search or employeeId)
    const totalCount = await collection.countDocuments(query);

    // Calculate total pages based on filtered totalCount
    const totalPages = Math.ceil(totalCount / limit);

    // Pagination logic: calculate documents to skip
    const skip = (page - 1) * limit;
    // Fetch paginated tasks based on query

    let tasks = await collection
      .find(query)
      .sort({ _id: -1 })// Sort by _id in descending order
      .skip(skip)
      .limit(limit)
      .toArray();

    // ---------------------------------------------------
    // 🔥 DEADLINE CHECK + AUTO UPDATE + AUTO NOTIFICATION
    // ---------------------------------------------------
    const now = new Date();
/*     const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const nowIST = new Date(now.getTime() + istOffsetMs); */

    for (const task of tasks) {
      if (
        task.dueDate &&
        task.status !== "DONE" &&
        task.status !== "OVERDUE"
      ) {
         // due date stored as YYYY-MM-DD → becomes UTC midnight
    const dueDateUTC = new Date(task.dueDate);

        // Calculate END of due date in IST (23:59:59.999 IST)
        // This converts UTC dueDate to IST end-of-day
       
        const dueEndUTC = new Date(dueDateUTC);
    dueEndUTC.setUTCHours(18, 29, 59, 999);// 23:59:59.999 IST = 18:29:59.999 UTC

        // Only mark OVERDUE if current IST time is AFTER end of due date
        if (now > dueEndUTC) {
          await collection.updateOne(
            { _id: task._id },
            {
              $set: {
                status: "OVERDUE",
                updatedAt: new Date(),
                overdueMarkedAt: new Date(),
              },
            }
          );

          // Emit socket event
          try {
            await axios.post(`${SOCKET_URL}/emit-task-event`, {
              event: "task-overdue",
              room: task.employee?.id || null,
              data: {
                taskId: task._id.toString(),
                name: task.name,
                dueDate: task.dueDate,
                message: "This task is now overdue!",
              },
            });
          } catch (err) {
            console.error("Socket emit failed:", err);
          }
        }
      }
    }

    // Re-fetch tasks after possible updates
    tasks = await collection
      .find(query)
      .sort({ _id: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    const tasksWithProgress = tasks.map((task) => ({
      ...task,
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : null,
      subtaskProgress: task.subtasks?.length
        ? Math.round(
            (task.subtasks.filter((s: any) => s.completed === true).length / task.subtasks.length) * 100
          )
        : 0,
      "employee.name": task.employee?.name || "Unassigned",
      "employee.assignedAt": task.employee?.assignedAt || null,
      "by.employeeName": task.by?.employeeName || "System",
    }));

    return NextResponse.json({
      tasks: tasksWithProgress,
      totalCount,
      totalPages,
      currentPage: page,
    });
  } catch (error: any) {
    console.error("GET /tasks error:", error);
    return NextResponse.json({ error: "Failed to fetch tasks" }, { status: 500 });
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
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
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

//HANDLE PUT REQUEST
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

    // Get current task for comparison
    const currentTask = await collection.findOne({ _id: new ObjectId(id) });
    if (!currentTask) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const updateData: any = {};

    if (body.name) updateData.name = body.name.trim();
    if (body.desc) updateData.desc = body.desc.trim();
    if (body.priority !== undefined) updateData.priority = body.priority;
    if (body.status !== undefined) {
      updateData.status = body.status;
      if (body.status === "DONE") {
        updateData.actualHours = body.actualHours ? Number(body.actualHours) : null;
        updateData.completedAt = new Date();
        // Prevent sending any future reminders
        updateData.preReminder_0900SentAt = currentTask.preReminder_0900SentAt || new Date();
        updateData.preReminder_2100SentAt = currentTask.preReminder_2100SentAt || new Date();
      }
      if (body.status === "PENDING" && currentTask.status !== "PENDING") {
        // Task reopened
        // Prevent sending any future reminders
        updateData.preReminder_0900SentAt = currentTask.preReminder_0900SentAt || new Date();
        updateData.preReminder_2100SentAt = currentTask.preReminder_2100SentAt || new Date();
        updateData.reopenedAt = new Date();
      }
    }
    if (body.startDate !== undefined) updateData.startDate = body.startDate ? new Date(body.startDate) : null;
   if (body.dueDate !== undefined && body.dueDate) {
      const newDueDate = new Date(body.dueDate);
      if (!currentTask.dueDate || new Date(currentTask.dueDate).getTime() !== newDueDate.getTime()) {
        // Due date changed → reset pre-reminders
        updateData.dueDate = newDueDate;
        updateData.preReminder_0900SentAt = null;
        updateData.preReminder_2100SentAt = null;
      }
    }
    if (body.estimatedHours !== undefined) updateData.estimatedHours = body.estimatedHours ? Number(body.estimatedHours) : null;
    if (body.actualHours !== undefined) updateData.actualHours = body.actualHours ? Number(body.actualHours) : null;
    if (body.img !== undefined) updateData.img = body.img;
    if (body.remark !== undefined) updateData.remark = body.remark;
    if (body.remarkUpdatedAt !== undefined) updateData.remarkUpdatedAt = body.remarkUpdatedAt;

    if (body.employee !== undefined) {
      updateData.employee = body.employee
        ? {
            ...body.employee,
            assignedAt: body.employee.assignedAt || new Date().toISOString(),
          }
        : null;
    }

    if (body.subtasks !== undefined) {
      if (!Array.isArray(body.subtasks)) {
        return NextResponse.json({ error: "subtasks must be an array" }, { status: 400 });
      }
      updateData.subtasks = body.subtasks;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ message: "No changes to apply" }, { status: 200 });
    }

    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { ...updateData, updatedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const updatedTask = await collection.findOne({ _id: new ObjectId(id) });

    // ────────────────────────────────────────────────
    // NOTIFICATIONS – Emit only when relevant changes occur
    // ────────────────────────────────────────────────
    const employeeId = updatedTask?.employee?.id;
    if (!employeeId) {
      // No assigned employee → no notification needed
      return NextResponse.json({ message: "Task updated successfully", task: updatedTask });
    }

    try {
      // 1. Priority changed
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

      // 2. New comment / remark added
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

      // 3. Task reopened (status changed back to PENDING from something else)
      if (body.status === "PENDING" && currentTask.status !== "PENDING") {
        await axios.post(`${SOCKET_URL}/emit-task-event`, {
          event: "taskReopened",
          room: employeeId,
          data: {
            taskId: id,
            name: updatedTask.name,
            message: `Task reopened: ${updatedTask.name}`,
          },
        });
      }

// If due date changed → reschedule reminder
/* if (
  body.dueDate !== undefined &&
  updatedTask.dueDate &&
  employeeId
) {
  await triggerReminderLambda({
    type: "RESCHEDULE_REMINDER",
    taskId: id,
    employeeId,
    dueDate: updatedTask.dueDate.toISOString(),
    taskName: updatedTask.name,
  });
} */

      // 4. General task updated (fallback for other changes)
      await axios.post(`${SOCKET_URL}/emit-task-event`, {
        event: "task-updated",
        room: employeeId,
        data: updatedTask,
      });
    } catch (err) {
      console.error("Notification emit failed:", err);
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

/*     if (taskToDelete?.employee?.id && taskToDelete?.dueDate) {
  await triggerReminderLambda({
    type: "CANCEL_REMINDER",
    taskId: id,
    employeeId: taskToDelete.employee.id,
  });
} */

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
