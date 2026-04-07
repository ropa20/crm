import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

export async function GET(
  req: NextRequest,
  { params }: { params: { userId: string } },
) {
  try {
    const userId = params.userId;

    if (!ObjectId.isValid(userId)) {
      return NextResponse.json(
        { success: false, message: "Invalid user ID" },
        { status: 400 },
      );
    }

    const client = await clientPromise;
    const db = client.db();

    const usersCollection = db.collection("users");
    const ordersCollection = db.collection("orders");
    const applicationsCollection = db.collection("applications");
    const cartsCollection = db.collection("carts");

    // ---------------- USER ----------------
    const user = await usersCollection.findOne({
      _id: new ObjectId(userId),
    });

    if (!user) {
      return NextResponse.json(
        { success: false, message: "User not found" },
        { status: 404 },
      );
    }

    // ---------------- ORDERS ----------------
    const orders = await ordersCollection
      .find({ userId })
      .sort({ createdAt: -1 })
      .toArray();

    const paidOrders = orders.filter(
      (o) => o.status === "payment_success" || o.payment?.status === "PAID",
    );

    const pendingOrders = orders.filter(
      (o) => !(o.status === "payment_success" || o.payment?.status === "PAID"),
    );

    // ---------------- APPLICATIONS ----------------
    const applications = await applicationsCollection
      .find({ userId })
      .sort({ createdAt: -1 })
      .toArray();

    // ---------------- CARTS ----------------
    const carts = await cartsCollection
      .find({ userId })
      .sort({ updatedAt: -1 })
      .toArray();

    // ---------------- RESPONSE ----------------
    return NextResponse.json({
      success: true,
      user,
      applications,
      paidOrders,
      pendingOrders,
      carts,
    });
  } catch (error) {
    console.error("SUMMARY API ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch user summary" },
      { status: 500 },
    );
  }
}
