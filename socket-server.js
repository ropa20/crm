import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import cron from "node-cron";
import { getDueReminders } from "./app/lib/reminders.js";
import { sendEmailOrPush } from "./app/lib/notifications.js";
import { getEmployeeById } from "./app/lib/employee.js";
import clientPromise from "./app/lib/mongodb.ts";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: [
      "http://localhost:3000",
      "https://europass-admin.vercel.app",
      "https://admin.yastudy.com",
    ],
    methods: ["GET", "POST"],
    credentials: true,
  },
});

app.use(cors());
app.use(express.json());

// Socket connection logic
io.on("connection", (socket) => {
  console.log(`✅ Connected: ${socket.id}`);

  socket.on("join", (roomId) => {
    if (!roomId) return;
    console.log(`📦 ${socket.id} joined room ${roomId}`);
    socket.join(roomId);
  });

  socket.on("disconnect", () => {
    console.log(`❌ Disconnected: ${socket.id}`);
  });
});

// Emit endpoint
app.post("/emit-task-event", (req, res) => {
  const { event, room, data } = req.body;
  if (!event || !room || !data) {
    return res.status(400).json({ error: "Missing event, room, or data" });
  }
  console.log(`📤 Emitting ${event} to room ${room}`);
  io.to(room).emit(event, data);
  return res.json({ success: true });
});

// ────────────────────────────────────────────────
// Helper function – MUST be defined BEFORE the cron that uses it
// ────────────────────────────────────────────────
async function getUpcomingDeadlines() {
  const client = await clientPromise;
  const db = client.db("mydatabase");
  const collection = db.collection("tasks");

  const now = new Date();

  // Start of today IST in UTC
  const todayStartIST_UTC = new Date(now.toISOString().split('T')[0] + 'T00:00:00Z');
  const todayStartUTC = new Date(todayStartIST_UTC.getTime() - 5.5 * 3600 * 1000);

  const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const tasks = await collection
    .find({
      dueDate: { $gte: todayStartUTC, $lte: in24Hours },
      status: { $nin: ["DONE", "OVERDUE"] },
      "employee.id": { $exists: true }
    })
    .toArray();

  return tasks.map(task => ({
    ...task,
    hoursLeft: Math.round((new Date(task.dueDate) - now) / (3600 * 1000)),
  }));
}

// ────────────────────────────────────────────────
// CRON: Reminders & upcoming deadlines (every minute)
// ────────────────────────────────────────────────
cron.schedule("* * * * *", async () => {
  console.log("🕒 Checking reminders & deadlines...");

  try {
    const reminders = await getDueReminders();
    console.log(`🔔 ${reminders.length} due reminders found`);

    // ... reminder handling code here (you had placeholder) ...

    // Upcoming deadlines
    const upcomingDeadlines = await getUpcomingDeadlines();
    console.log(`⏰ ${upcomingDeadlines.length} upcoming deadlines found`);

    for (const task of upcomingDeadlines) {
      const employeeId = task.employee?.id;
      if (!employeeId) continue;

      let timeLeftMessage = "";
      if (task.hoursLeft <= 24 && task.hoursLeft > 1) {
        timeLeftMessage = `Task "${task.name}" is due in less than 24 hours!`;
      } else if (task.hoursLeft <= 1) {
        timeLeftMessage = `URGENT: Task "${task.name}" is due in less than 1 hour!`;
      }

      if (timeLeftMessage) {
        io.to(employeeId).emit("deadlineReminder", {
          taskId: task._id.toString(),
          name: task.name,
          dueDate: task.dueDate,
          hoursLeft: task.hoursLeft,
          message: timeLeftMessage,
          type: "deadline",
        });

        const employee = await getEmployeeById(employeeId);
        const phone = employee?.basicField?.phoneNumber;
        if (phone) {
          await sendEmailOrPush({
            phoneNumber: phone,
            message: timeLeftMessage,
            type: "deadline",
            taskId: task._id.toString(),
          });
        }
      }
    }

    console.log("✅ Reminder & deadline check complete");
  } catch (err) {
    console.error("❌ Cron Error:", err);
  }
});

// You need to implement this function in your lib/tasks.js or similar
// Inside socket-server.js

async function getUpcomingDeadlines() {
  try {
    const client = await clientPromise;           // ← connect here
    const db = client.db("mydatabase");           // ← get db instance
    const collection = db.collection("tasks");

    const now = new Date();
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const tasks = await collection
      .find({
        dueDate: { $gte: now, $lte: in24Hours },
        status: { $nin: ["DONE", "OVERDUE"] },
      })
      .toArray();

    return tasks.map((task) => ({
      ...task,
      hoursLeft: Math.round((new Date(task.dueDate) - now) / (1000 * 60 * 60)),
    }));
  } catch (err) {
    console.error("Error in getUpcomingDeadlines:", err);
    return [];
  }
}
server.listen(5000, () => {
  console.log("🚀 Socket server running on port 5000");
});