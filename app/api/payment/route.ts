// app/api/payment/route.ts
import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";
import { sendEmail } from "@/app/lib/ses";
import { paymentReceivedTemplate } from "@/app/email/paymentReceivedTemplate";
import { paymentReceiptTemplate } from "@/app/email/paymentReceiptTemplate";
import {paymentFailedTemplate} from "@/app/email/paymentFailedTemplate";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const {
      userId,
      applicationId,
      serviceName,
      amount,
      transactionId,
      paymentStatus,
    } = body;

    const client = await clientPromise;
    const db = client.db("mydatabase");

    // SAVE PAYMENT
    const paymentData = {
      userId: new ObjectId(userId),
      applicationId: new ObjectId(applicationId),
      serviceName,
      amount,
      transactionId,
      paymentStatus,
      createdAt: new Date(),
    };

    await db.collection("payments").insertOne(paymentData);

    // GET USER DATA
    const user = await db
      .collection("users")
      .findOne({ _id: new ObjectId(userId) });

    const userEmail = user?.email;
    const userName = user?.name || "User";

    if (!userEmail) {
      return NextResponse.json(
        { error: "User email not found." },
        { status: 400 }
      );
    }

    // PDF DOWNLOAD URL
    const receiptUrl =
      `https://yastudy.com/api/payment/generate-receipt/${applicationId}?` +
      `name=${encodeURIComponent(userName)}` +
      `&serviceName=${encodeURIComponent(serviceName)}` +
      `&amount=${amount}` +
      `&transactionId=${transactionId}` +
      `&paidAt=${encodeURIComponent(new Date().toISOString())}`;

    // PAYMENT SUCCESS EMAIL
    if (paymentStatus === "SUCCESS") {
      const successHtml = paymentReceivedTemplate(
        userName,
        serviceName,
        amount,
        transactionId
      );

      await sendEmail({
        to: userEmail,
        subject: "Payment Successful ✔",
        html: successHtml,
      });
    }


if (paymentStatus === "FAILED") {
      const failedHtml = paymentFailedTemplate(
        userName,
        serviceName,
        amount,
        transactionId
      );

      await sendEmail({
        to: userEmail,
        subject: "Payment Failed ❌ — Please Try Again",
        html: failedHtml,
      });
    }


    // PAYMENT RECEIPT EMAIL
    const receiptHtml = paymentReceiptTemplate({
      name: userName,
      serviceName,
      amount,
      transactionId,
      paidAt: new Date().toISOString(),
      receiptUrl,
      applicationId: String(applicationId),
    });

    await sendEmail({
      to: userEmail,
      subject: "Your Payment Receipt",
      html: receiptHtml,
    });

    return NextResponse.json(
      { message: "Payment saved & emails sent successfully." },
      { status: 200 }
    );
  } catch (error) {
    console.error("Payment Route Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
