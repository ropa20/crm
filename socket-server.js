// socket-server.js
import http from "http";
import { Server } from "socket.io";

const httpServer = http.createServer();
const io = new Server(httpServer, {
  cors: {
    origin: [
      "http://localhost:3000",             // Next.js local dev URL
      "https://europass-admin.vercel.app",  // your Vercel frontend URL
      "https://admin.yastudy.com",            // your AWS frontend URL (if different)
    ],
    methods: ["GET", "POST"],
  },
});

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  socket.on("join", (room) => {
    socket.join(room);
    console.log(`${socket.id} joined room ${room}`);
  });

  socket.on("leave", (room) => {
    socket.leave(room);
    console.log(`${socket.id} left room ${room}`);
  });

  socket.on("newMessage", (msg) => {
    io.to(msg.room).emit("newMessage", msg);
  });

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });
});

const PORT = process.env.SOCKET_PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`Socket.IO server running on port ${PORT}`);
});
