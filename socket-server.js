import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

app.use(cors());
app.use(express.json());

io.on("connection", (socket) => {
  console.log("✅ Socket connected:", socket.id);

  socket.on("join", (employeeId) => {
    console.log("📌 Socket joining room:", employeeId);
    socket.join(employeeId);
  });
});

app.post("/emit-task-event", (req, res) => {
  const { event, room, data } = req.body;
  console.log(`📢 Emitting '${event}' to room '${room}'`, data);
  io.to(room).emit(event, data);
  res.json({ status: "ok" });
});

server.listen(5000, () => {
  console.log("🚀 Socket server running on port 5000");
});
