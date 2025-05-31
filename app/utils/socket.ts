// file: utils/socket.ts
import { io } from "socket.io-client";

const socket = io("http://localhost:3000", {  // Replace with your actual server URL
    transports: ["websocket"],
    autoConnect: false // Prevent auto-connection
});

export default socket;