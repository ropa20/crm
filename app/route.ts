import { NextResponse } from "next/server";

export function GET(req: Request) {
  const origin = req.headers.get("host")
    ? `https://${req.headers.get("host")}` // Adjust for HTTPS
    : "";
  const pathname = new URL(req.url).pathname;

  // Ensure static files and assets are not redirected
  if (
    pathname.startsWith("/_next/static") ||
    pathname.startsWith("/logo.png")
  ) {
    return NextResponse.next(); // Allow static assets to be served
  }

  // Redirect root /admin to /auth
  if (pathname === "/admin/") {
    const url = new URL("/admin/auth", origin);
    return NextResponse.redirect(url);
  }

  return NextResponse.next(); // Default behavior for other routes
}
