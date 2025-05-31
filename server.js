// server.js
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const next = require("next");

const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler(); // ✅ Correct way

app.prepare().then(() => {
    const server = express();
    const httpServer = http.createServer(server);

    const io = new Server(httpServer, {
        cors: {
            origin: "*",
        },
    });

    // Store the io instance globally
    global._io = io;

    io.on("connection", (socket) => {
        console.log("Socket connected:", socket.id);

        socket.on("join", (employeeId) => {
            socket.join(employeeId); // Join the employee's room
            console.log(`Socket ${socket.id} joined room ${employeeId}`);
        });

        socket.on("leave", (employeeId) => {
            socket.leave(employeeId); // Leave the employee's room
            console.log(`Socket ${socket.id} left room ${employeeId}`);
        });

        socket.on("taskUpdated", (task) => {
            // Get all the sockets in this room
            const socketsInRoom = io.sockets.adapter.rooms.get(task?.employee?.id);

            // Check if room exists and then send it to sockets in room
            if (socketsInRoom) {
                // Convert set to array
                const socketIdsArray = Array.from(socketsInRoom);

                // Get connected socket objects based on socket id's
                const connectedSockets = socketIdsArray.map(
                    (socketId) => io.sockets.sockets.get(socketId) // This will get the actual socket object
                );

                // Emit event to all the sockets in this room
                connectedSockets.forEach((s) => {
                    s.emit("taskUpdated", task);
                });
            }
            // Remove the code that updates taskmanage because it will be updated by refetching
        });

        socket.on("taskDeleted", (task) => {
            // Get all the sockets in this room
            const socketsInRoom = io.sockets.adapter.rooms.get(task?.employee?.id);

            // Check if room exists and then send it to sockets in room
            if (socketsInRoom) {
                // Convert set to array
                const socketIdsArray = Array.from(socketsInRoom);

                // Get connected socket objects based on socket id's
                const connectedSockets = socketIdsArray.map(
                    (socketId) => io.sockets.sockets.get(socketId) // This will get the actual socket object
                );

                // Emit event to all the sockets in this room
                connectedSockets.forEach((s) => {
                    s.emit("taskDeleted", task);
                });
            }
            // Remove the code that updates taskmanage because it will be updated by refetching
        });

        socket.on("newTask", (task) => {
            // Get all the sockets in this room
            const socketsInRoom = io.sockets.adapter.rooms.get(task?.employee?.id);

            // Check if room exists and then send it to sockets in room
            if (socketsInRoom) {
                // Convert set to array
                const socketIdsArray = Array.from(socketsInRoom);

                // Get connected socket objects based on socket id's
                const connectedSockets = socketIdsArray.map(
                    (socketId) => io.sockets.sockets.get(socketId) // This will get the actual socket object
                );

                // Emit event to all the sockets in this room
                connectedSockets.forEach((s) => {
                    s.emit("newTask", task);
                });
            }
            // Remove the code that updates taskmanage because it will be updated by refetching
        });

        socket.on("taskManageUpdated", (task) => {
            io.emit("taskManageUpdated", task); // Send to ALL connected clients
        });

        socket.on("disconnect", () => {
            console.log("Socket disconnected:", socket.id);
        });
    });

    // Let Next.js handle all other routes
    server.all("*", (req, res) => {
        return handle(req, res); // ✅ NOT this.requestHandler
    });

    const PORT = process.env.PORT || 3000;
    httpServer.listen(PORT, () => {
        console.log(`> Server running on http://localhost:${PORT}`);
    });
});