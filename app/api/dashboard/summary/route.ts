// pages/api/summary.js
import { NextResponse } from "next/server";
import clientPromise from "../../../lib/mongodb";
import { ObjectId } from "mongodb";

export async function GET(request) {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");

    // Get role from request
    const { searchParams } = new URL(request.url);
    const role = searchParams.get("role");

    const employeeCount = await db.collection("employees").countDocuments();
    const clientCount = await db.collection("clients").countDocuments();
    const contactCount = await db.collection("contacts").countDocuments();
    const visitCount = await db.collection("visits").countDocuments();
    const paymentCount = await db.collection("payments").countDocuments();
    const blogCount = await db.collection("blogs").countDocuments();
    const counsellingCount = await db.collection("counselling").countDocuments();
    const mydatabaseCount = await db.collection("database").countDocuments();
    const groundLeadCount = await db.collection("leads").countDocuments();
    const studentDatabse = await db
      .collection("student-database-backup")
      .countDocuments();

    const databaseManagementCount = studentDatabse + groundLeadCount;

    const enquiryCount = contactCount + visitCount + paymentCount;

    // Max values
    const maxEmployees = 100;
    const maxClients = 500;
    const maxEnquiry = 200;
    const maxBlogs = 50;
    const maxDatabaseManagement = 450;
    const maxMydatabase = 300;

    // Base response
    const response = {
      employees: { value: employeeCount, maxValue: maxEmployees },
      clients: { value: clientCount, maxValue: maxClients },
      enquiry: { value: enquiryCount, maxValue: maxEnquiry },
      blogs: { value: blogCount, maxValue: maxBlogs },
      databaseManagement: {
        value: databaseManagementCount,
        maxValue: maxDatabaseManagement,
      },
      mydatabase: { value: mydatabaseCount, maxValue: maxMydatabase },
    };

    // Only ADMIN sees employee count
    if (role === "ADMIN") {
      response.employees = {
        value: employeeCount,
        maxValue: maxEmployees,
      };
    }

    return NextResponse.json(response);
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}