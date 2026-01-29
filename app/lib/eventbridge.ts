import {
  SchedulerClient,
  CreateScheduleCommand,
} from "@aws-sdk/client-scheduler";

const scheduler = new SchedulerClient({
  region: process.env.AWS_REGION!,
});

/**
 * Converts JS Date → AWS Scheduler at() expression
 * Example: at(2026-02-02T12:30:00)
 */
function toAwsAtExpression(date: Date): string {
  const iso = date.toISOString(); // 2026-02-02T12:30:00.000Z
  const clean = iso.split(".")[0]; // remove .000Z
  return `at(${clean})`;
}

export async function createOneTimeSchedule(
  scheduleName: string,
  scheduleTime: Date,
  payload: any
) {
  if (!process.env.REMINDER_LAMBDA_ARN) {
    throw new Error("REMINDER_LAMBDA_ARN not set");
  }

  if (!process.env.SCHEDULER_ROLE_ARN) {
    throw new Error("SCHEDULER_ROLE_ARN not set");
  }

  await scheduler.send(
    new CreateScheduleCommand({
      Name: scheduleName,
      ScheduleExpression: toAwsAtExpression(scheduleTime),
      FlexibleTimeWindow: { Mode: "OFF" },
      Target: {
        Arn: process.env.REMINDER_LAMBDA_ARN, // ✅ LAMBDA ARN
        RoleArn: process.env.SCHEDULER_ROLE_ARN, // ✅ IAM ROLE
        Input: JSON.stringify(payload),
      },
    })
  );
}
