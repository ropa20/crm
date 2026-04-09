// api/auth/hr/login
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import clientPromise from "@/app/lib/mongodb";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

// Function to get HR by email
async function getHRByEmail(email: string) {
  const client = await clientPromise;
  const db = client.db("mydatabase");
  return db.collection("hrs").findOne({ "basicField.email": email });
}

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    // Retrieve HR by email
    const hr = await getHRByEmail(email);

    // Validate HR existence, status, and password
    if (!hr) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (hr.basicField.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Account is inactive. Please contact support." },
        { status: 403 }
      );
    }

    if (hr.basicField.password !== password) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: hr._id, email: hr.basicField.email },
      JWT_SECRET,
      { expiresIn: "7d" } // Token expires in 7 days
    );

    // Return the token to the client
    return NextResponse.json(
      { token, hrEmail: hr.basicField.email, role: "HR" },
      { status: 200 }
    );
  } catch (error) {
    console.error("HR Login error:", error);
    return NextResponse.json(
      { error: "An error occurred while processing the login request." },
      { status: 500 }
    );
  }
}
