import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { sendEmail } from "@/app/lib/ses";
import { ObjectId } from "mongodb";      

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, subject, html } = body;

    if (!userId || !subject || !html) {
      return NextResponse.json(
        { error: "userId, subject and html are required!" },
        { status: 400 }
      );
    }

    if (!ObjectId.isValid(userId)) {
      return NextResponse.json(
        { error: "Invalid userId" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("mydatabase");

    // Fetch user from DB
    const user = await db
      .collection("users")
      .findOne({ _id: new ObjectId(userId) });

    if (!user || !user.email) {
      return NextResponse.json(
        { error: "User not found or user email missing" },
        { status: 404 }
      );
    }

    // ✔ FIXED sendEmail() call
    await sendEmail({
      to: user.email,
      subject,
      html
    });

    return NextResponse.json(
      { success: true, message: "Email sent successfully" },
      { status: 200 }
    );

  } catch (error: any) {
    console.error("Email Sender Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to send email" },
      { status: 500 }
    );
  }
}
