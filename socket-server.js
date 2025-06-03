// socket-server.js
import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: [
      "http://localhost:3000",             // Next.js local dev
      "https://europass-admin.vercel.app",  // Vercel frontend
      "https://admin.yastudy.com",         // AWS frontend
    ],
    methods: ["GET", "POST"],
    credentials: true,
  },
});

app.use(cors());
app.use(express.json());

io.on("connection", (socket) => {
  console.log(`✅ Client connected with socket.id = ${socket.id}`);

  socket.on("join", (roomId) => {
    console.log(`📦 Socket ${socket.id} joining room ${roomId}`);
    socket.join(roomId);
  });
});

// This route must be outside of io.on("connection") if you want it to work
app.post("/emit-task-event", (req, res) => {
  const { event, room, data } = req.body;

  if (!room) {
    console.warn("⚠️ No room specified for emit-task-event");
    return res.status(400).json({ error: "Room is required" });
  }

  console.log(`📢 Emitting '${event}' to room '${room}'`, data);
  io.to(room).emit(event, data);
  return res.json({ success: true });
});

server.listen(5000, () => {
  console.log("🚀 Socket server running on port 5000");
});
