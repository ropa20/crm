import clientPromise from "@/app/lib/mongodb";
import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const employeeId = url.searchParams.get("employeeId");

    if (!employeeId) {
      return NextResponse.json({ error: "Missing employeeId" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("mydatabase");

    // Fetch the employee document to check permissions
    const employee = await db.collection("employees").findOne({ _id: new ObjectId(employeeId) });
    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    const permissions = employee.permissions || {};
    const canViewEnquiry = Array.isArray(permissions.enquiry) && permissions.enquiry.includes("view");
    const canViewUserAdmission =
      Array.isArray(permissions.userAdmission) && permissions.userAdmission.includes("view");

    const results: Record<string, any> = {};

    // Compute the current IST time (YYYY-MM-DDTHH:mm)
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000; // 5 hours 30 minutes in milliseconds
    const currentTime = new Date(now.getTime() + istOffset).toISOString().slice(0, 16);
    console.log("Current IST Time:", currentTime);

    // Fetch reminders for the employee
    const reminders = await db.collection("reminders").find({
      employeeId,
      time: { $lte: currentTime },
      notified: false,
    }).toArray();

    results.reminders = reminders;

    // Fetch tasks for the employee
    const tasks = await db.collection("tasks").find({
      "employee.id": employeeId,
       notified: false,
    }).toArray();
    
    results.tasks = tasks;
    
    // If the employee has enquiry permissions, fetch other collections filtering by notified: false
    if (canViewEnquiry) {
      const [contacts, visit, payments] = await Promise.all([
        db.collection("contacts").find({ notified: false }).toArray(),
        db.collection("visit").find({ notified: false }).toArray(),
        db.collection("payments").find({ notified: false }).toArray(),
      ]);
      results.contacts = contacts;
      results.visit = visit;
      results.payments = payments;
    }
    // If the employee has userAdmission permissions, fetch admissions and users with notified: false
    if (canViewUserAdmission) {
      const [admissions, users] = await Promise.all([
        db.collection("admissions").find({ notified: false }).toArray(),
        db.collection("users").find({ notified: false }).toArray(),
      ]);
      results.admissions = admissions;
      results.users = users;
    }

    return NextResponse.json({ success: true, data: results });
  } catch (error: any) {
    console.error("Error in merged poll route:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
