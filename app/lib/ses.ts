// app/lib/ses.ts  (or wherever your SES client lives)

import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";

// Always connect to Mumbai (ap-south-1)
const ses = new SESClient({
  region: "ap-south-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

interface SendMailProps {
  to: string;
  subject: string;
  html: string;
  from?: string;           // ← NEW: optional custom From address
  replyTo?: string[];      // optional: you can also add ReplyTo if needed
}

export async function sendEmail({
  to,
  subject,
  html,
  from,                    // now optional
  replyTo,
}: SendMailProps) {
  const sender = from || process.env.SES_SENDER_EMAIL!;  // fallback to .env default

  try {
    const command = new SendEmailCommand({
      Source: sender,  // ← this is the From address SES uses

      Destination: { ToAddresses: [to] },

      Message: {
        Subject: { Data: subject },
        Body: { Html: { Data: html } },
      },

      // Optional: if you want replies to go somewhere else
      ReplyToAddresses: replyTo || undefined,
    });

    const result = await ses.send(command);
    console.log(`✅ SES Email sent from ${sender} → ${to} | MessageId: ${result.MessageId}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to send SES email from ${sender}:`, error);
    return false;
  }
}