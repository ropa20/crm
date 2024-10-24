// app/api/auth/login/route.ts
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import clientPromise from "@/app/lib/mongodb";

// Function to get employee data from MongoDB
async function getEmployeeByEmail(email: string) {
  const client = await clientPromise;
  const db = client.db("mydatabase"); // Replace with your database name
  const employee = await db.collection("employees").findOne({ email });
  return employee;
}

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    // Fetch employee data from MongoDB
    const employee = await getEmployeeByEmail(email);

    // If no employee is found
    if (!employee) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    // Assuming you're skipping password verification for now
    // Generate the JWT token
    const token = jwt.sign(
      { id: employee._id, email: employee.email },
      process.env.JWT_SECRET!,
      { expiresIn: "1h" }
    );

    // Return the JWT token as part of the response
    return NextResponse.json({ token }, { status: 200 });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "An error occurred while processing the login request." },
      { status: 500 }
    );
  }
}
