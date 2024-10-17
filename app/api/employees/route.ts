import { NextResponse } from "next/server";
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";

// Function to connect to MongoDB and get the employees collection
async function getEmployeesCollection() {
  const client = await clientPromise;
  const db = client.db("mydatabase");
  return db.collection("employees");
}

// POST API - Create Employee
export async function POST(request: Request) {
  try {
    const employeeData = await request.json();
    const {
      name,
      email,
      mobile,
      pan,
      aadhar,
      address,
      gender,
      username,
      password,
      bankAccountNumber,
      ifscCode,
      adharDocument,
      panDocument,
      tenthMarksheet,
      twelvethMarksheet,
      ugMarksheet,
      pgMarksheet,
      salarySlip,
      expLetter,
      jobRole,
    } = employeeData;

    // Basic validation
    if (
      !name ||
      !email ||
      !mobile ||
      !pan ||
      !aadhar ||
      !address ||
      !gender ||
      !username ||
      !password ||
      !bankAccountNumber ||
      !ifscCode ||
      !adharDocument ||
      !panDocument ||
      !tenthMarksheet ||
      !twelvethMarksheet ||
      !ugMarksheet ||
      !pgMarksheet ||
      !salarySlip ||
      !expLetter ||
      !jobRole
    ) {
      return NextResponse.json(
        { error: "All fields are required." },
        { status: 400 }
      );
    }

    const employeesCollection = await getEmployeesCollection();
    const result = await employeesCollection.insertOne({
      name,
      email,
      mobile,
      pan,
      aadhar,
      address,
      gender,
      username,
      password, // In production, password should be hashed
      bankAccountNumber,
      ifscCode,
      adharDocument, // Store file URLs or paths
      panDocument,
      tenthMarksheet,
      twelvethMarksheet,
      ugMarksheet,
      pgMarksheet,
      salarySlip,
      expLetter,
      jobRole,
      createdAt: new Date(),
    });

    return NextResponse.json({
      message: "Employee created successfully",
      result,
    });
  } catch (e) {
    console.error("Failed to create employee:", e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// GET API - Fetch Employee by ID or Get All Employees
export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  console.log("id", id);

  try {
    const employeesCollection = await getEmployeesCollection();

    if (id) {
      // Validate the ID before attempting to query
      if (!ObjectId.isValid(id)) {
        return NextResponse.json(
          { error: "Invalid employee ID" },
          { status: 400 }
        );
      }

      // Fetch a specific employee by ID
      const employee = await employeesCollection.findOne({
        _id: new ObjectId(id),
      });
      if (!employee) {
        return NextResponse.json(
          { error: "Employee not found" },
          { status: 404 }
        );
      }
      return NextResponse.json(employee, { status: 200 });
    } else {
      // Fetch all employees if no ID is provided
      const employees = await employeesCollection.find().toArray();
      return NextResponse.json(employees, { status: 200 });
    }
  } catch (error) {
    console.error("Error fetching employee:", error);
    return NextResponse.json(
      { error: "Failed to fetch employee" },
      { status: 500 }
    );
  }
}

// PUT API - Update Employee by ID
export async function PUT(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");

  if (!id || !ObjectId.isValid(id)) {
    return NextResponse.json(
      { error: "Invalid or missing ID" },
      { status: 400 }
    );
  }

  const updates: Partial<{
    name: string;
    email: string;
    mobile: string;
    pan: string;
    aadhar: string;
    address: string;
    gender: string;
    username: string;
    password: string;
    bankAccountNumber: string;
    ifscCode: string;
    adharDocument: string;
    panDocument: string;
    tenthMarksheet: string;
    twelvethMarksheet: string;
    ugMarksheet: string;
    pgMarksheet: string;
    salarySlip: string;
    expLetter: string;
    jobRole: string;
  }> = await request.json();

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No valid fields to update" },
      { status: 400 }
    );
  }

  try {
    const employeesCollection = await getEmployeesCollection();
    const result = await employeesCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updates }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { error: "No employee found with that ID" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Employee updated successfully" });
  } catch (error) {
    console.error("Failed to update employee:", error);
    return NextResponse.json(
      { error: "Failed to update employee" },
      { status: 500 }
    );
  }
}

// DELETE API - Delete Employee by ID
export async function DELETE(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");

  if (!id || !ObjectId.isValid(id)) {
    return NextResponse.json(
      { error: "Invalid or missing ID" },
      { status: 400 }
    );
  }

  try {
    const employeesCollection = await getEmployeesCollection();
    const result = await employeesCollection.deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: "No employee found with that ID" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Employee deleted successfully" });
  } catch (error) {
    console.error("Failed to delete employee:", error);
    return NextResponse.json(
      { error: "Failed to delete employee" },
      { status: 500 }
    );
  }
}

