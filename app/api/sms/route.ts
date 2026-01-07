/* import { NextRequest, NextResponse } from "next/server";
import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";

const sns = new SNSClient({
  region: "ap-south-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

export async function POST(req: NextRequest) {
  try {
    const { phoneNumber: rawPhone, serviceName, message } = await req.json();
    const phoneNumber = String(rawPhone || "").replace(/\s+/g, "");

    if (!phoneNumber.startsWith("+")) {
      return NextResponse.json(
        { message: "Phone number must be in E.164 format (e.g. +91XXXXXXXXXX)" },
        { status: 400 }
      );
    }

    if (!serviceName) {
      return NextResponse.json(
        { message: "Missing serviceName" },
        { status: 400 }
      );
    }

    // Use custom message if provided, otherwise use default
    const finalMessage = message || `Your ${serviceName} application has been updated. Check your Yastudy dashboard.`;

    const cmd = new PublishCommand({
      PhoneNumber: phoneNumber,
      Message: finalMessage,
      MessageAttributes: {
        "AWS.SNS.SMS.SenderID": {
          DataType: "String",
          StringValue: "YASTUD",
        },
        "AWS.SNS.SMS.SMSType": {
          DataType: "String",
          StringValue: "Transactional",
        },
      },
    });

    const res = await sns.send(cmd);

    return NextResponse.json({
      message: "SMS sent successfully",
      messageId: res.MessageId,
    });
  } catch (err: any) {
    console.error("Error sending SMS:", err);
    return NextResponse.json(
      { message: "Internal server error", details: err.message },
      { status: 500 }
    );
  }
} */