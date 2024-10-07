// app/api/send-email/route.ts
import { NextResponse } from "next/server";
import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";

// Initialize SES client
const sesClient = new SESClient({
  region: "us-east-1", // Replace with your AWS region
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!, // Add to your .env.local file
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!, // Add to your .env.local file
  },
});

export async function POST(req: Request) {
  try {
    // Parse the request body to extract the email
    const { email } = await req.json();

    // Email content setup
    const params = {
      Source: process.env.SES_EMAIL_FROM!, // Verified sender email
      Destination: {
        ToAddresses: [email], // Recipient's email
      },
      Message: {
        Subject: {
          Data: "Welcome to Our Website!",
        },
        Body: {
          Text: {
            Data: "Hello! Thank you for visiting our website. We appreciate your interest.",
          },
        },
      },
    };

    // Send email command
    const command = new SendEmailCommand(params);
    await sesClient.send(command);

    // Respond with success message
    return NextResponse.json({ message: "Email sent successfully!" });
  } catch (error) {
    console.error("Error sending email:", error);
    // Respond with an error message
    return NextResponse.json(
      { message: "Error sending email" },
      { status: 500 }
    );
  }
}
