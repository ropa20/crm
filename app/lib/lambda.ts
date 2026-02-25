import { LambdaClient, InvokeCommand } from "@aws-sdk/client-lambda";

const client = new LambdaClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

export async function triggerReminderLambda(payload: any) {
  try {
    const command = new InvokeCommand({
      FunctionName: process.env.REMINDER_LAMBDA_NAME, // e.g. task-reminder-scheduler
      InvocationType: "Event", // async invocation (non-blocking)
      Payload: Buffer.from(JSON.stringify(payload)),
    });

    await client.send(command);
    console.log("Lambda reminder triggered:", payload.taskId);
  } catch (err) {
    console.error("Lambda invocation failed:", err);
    // Do NOT throw → task API must not fail
  }
}