// app/api/auth/login/route.ts
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import clientPromise from "@/app/lib/mongodb";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

// Function to get employee by email
async function getEmployeeByEmail(email: string) {
  const client = await clientPromise;
  const db = client.db("mydatabase");
  const employee = await db
    .collection("employees")
    .findOne({ "basicField.email": email });
  return employee;
}

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    // Retrieve employee by email
    const employee = await getEmployeeByEmail(email);
    console.log(employee, password);

    // Check if the employee exists and the password matches
    if (!employee || employee.basicField.password !== password) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: employee._id, email: employee.basicField.email },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    // Return the token to the client
    return NextResponse.json(
      { token, employeeEmail: employee.basicField.email },
      { status: 200 }
    );
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "An error occurred while processing the login request." },
      { status: 500 }
    );
  }
}
