import { NextResponse } from "next/server";

export function GET(req: Request) {
  const origin = req.headers.get("host")
    ? `http://${req.headers.get("host")}`
    : ""; // Adjust for HTTPS if needed
  const url = new URL("/auth", origin);
  return NextResponse.redirect(url);
}
