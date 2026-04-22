import { NextRequest, NextResponse } from "next/server";

// GET /api/check-ip
// Returns the public IP address of whoever is making the request.
// All devices on the same office WiFi/router share the same public IP.
export async function GET(req: NextRequest) {
  const forwarded = req.headers.get("x-forwarded-for");
  const realIp    = req.headers.get("x-real-ip");

  // x-forwarded-for can be a comma-separated list; take the first (client IP)
  const ip = forwarded
    ? forwarded.split(",")[0].trim()
    : realIp ?? "unknown";

  return NextResponse.json({ ip });
}
