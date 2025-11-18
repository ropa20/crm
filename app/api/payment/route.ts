// app/api/payment/route.ts
import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";
import { sendEmail } from "@/app/lib/ses";
import { paymentReceivedTemplate } from "@/app/email/paymentReceivedTemplate";
import { paymentReceiptTemplate } from "@/app/email/paymentReceiptTemplate";
import { paymentFailedTemplate } from "@/app/email/paymentFailedTemplate";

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
    const db = client.db("applications");

    await db.collection("payments").insertOne({
      userId: new ObjectId(userId),
      applicationId: new ObjectId(applicationId),
      serviceName,
      amount,
      transactionId,
      paymentStatus,
      createdAt: new Date(),
    });

    // GET USER DATA
    const user = await db
      .collection("users")
      .findOne({ _id: new ObjectId(userId) });

    const userEmail = user?.email;
    const userName = user?.name || "User";

    if (!userEmail) return NextResponse.json({ error: "User email not found" });

     // PDF DOWNLOAD URL
    const receiptUrl =
      `https://yastudy.com/api/payment/generate-receipt/${applicationId}?` +
      `name=${encodeURIComponent(userName)}` +
      `&serviceName=${encodeURIComponent(serviceName)}` +
      `&amount=${amount}` +
      `&transactionId=${transactionId}` +
      `&paidAt=${encodeURIComponent(new Date().toISOString())}`;

    // PAYMENT SUCCESS EMAIL
      if (paymentStatus === "PAID") {
      await sendEmail({
        to: userEmail,
        subject: "Payment Successful ✔",
        html: paymentReceivedTemplate(
          userName,
          serviceName,
          amount,
          transactionId
        ),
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
      html: paymentReceiptTemplate({
        name: userName,
        serviceName,
        amount,
        transactionId,
        receiptUrl,
        applicationId,
        paidAt: new Date().toISOString(),
      }),
    });

    return NextResponse.json({ message: "CRM email sent" });
  } catch (err) {
    console.error("CRM Payment Error:", err);
    return NextResponse.json({ error: "Internal Server Error" });
  }
}
