// socket-server.js
import http from "http";
import express from "express";
import { Server } from "socket.io";
import bodyParser from "body-parser";

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
  origin: [
      "http://localhost:3000",             // Next.js local dev URL
      "https://europass-admin.vercel.app",  // your Vercel frontend URL
      "https://admin.yastudy.com",            // your AWS frontend URL (if different)
    ],    methods: ["GET", "POST"],
  },
});

app.use(bodyParser.json());

// 🔥 HTTP Endpoint to emit task update
app.post("/emit-task-event", (req, res) => {
  const { event, data, room } = req.body;

  if (!event || !data) {
    return res.status(400).json({ error: "event and data are required" });
  }

  if (room) {
    io.to(room).emit(event, data);
  } else {
    io.emit(event, data);
  }
  return res.status(200).json({ success: true });
});

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  socket.on("join", (userId) => {
    console.log("→ join event for userId:", userId);
    socket.join(userId);
  });

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });
});

const PORT = process.env.SOCKET_PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`Socket.IO server running on port ${PORT}`);
});
