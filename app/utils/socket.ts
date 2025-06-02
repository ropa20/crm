// utils/socket.ts
import { io } from "socket.io-client";

let serverURL: string;

if (process.env.NODE_ENV === 'development') {
  serverURL = "http://localhost:3000";
} else {
  // In production, dynamically determine the origin
  if (typeof window !== 'undefined') {
    serverURL = window.location.origin; // Get the current domain
  } else {
    // Handle server-side rendering or build time (e.g., Vercel/Netlify builds)
    // Provide a default production URL or read from an environment variable
    serverURL = process.env.NEXT_PUBLIC_DEFAULT_SERVER_URL || "https://admin.yastudy.com/"; // Fallback
  }
}

const socket = io(serverURL, {
  transports: ["websocket"],
  autoConnect: false,
});

export default socket;