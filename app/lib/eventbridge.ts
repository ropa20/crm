import {
  SchedulerClient,
  CreateScheduleCommand,
  DeleteScheduleCommand,
} from "@aws-sdk/client-scheduler";

const scheduler = new SchedulerClient({
  region: process.env.AWS_REGION,
});

/**
 * Create one-time EventBridge schedule
 */
export async function createOneTimeSchedule(
  scheduleName: string,
  runAt: Date,
  payload: Record<string, any>
) {
  // IMPORTANT: Scheduler expects UTC, never convert to IST
  const isoUtc = runAt.toISOString().split(".")[0]; // "2026-02-13T12:30:00"

  console.log(`[EventBridge] Creating schedule: ${scheduleName} @ ${isoUtc} (UTC)`);

  try {
    const command = new CreateScheduleCommand({
      Name: scheduleName,
      ScheduleExpression: `at(${isoUtc})`, // <-- FIXED
      FlexibleTimeWindow: { Mode: "OFF" },
      Target: {
        Arn: process.env.REMINDER_LAMBDA_ARN!,
        RoleArn: process.env.SCHEDULER_ROLE_ARN!,
        Input: JSON.stringify(payload),
      },
      ActionAfterCompletion: "DELETE",
    });

    await scheduler.send(command);
    console.log(`[EventBridge] Created: ${scheduleName}`);
    return true;
  } catch (error: any) {
    if (error.name === "ConflictException") {
      console.warn(`[EventBridge] Conflict → recreating: ${scheduleName}`);
      await deleteSchedule(scheduleName);
      return createOneTimeSchedule(scheduleName, runAt, payload);
    }

    console.error(`[EventBridge] Create failed: ${scheduleName}`, {
      code: error.code,
      name: error.name,
      message: error.message,
    });
    throw error;
  }
}


/**
 * Delete schedule
 */
export async function deleteSchedule(scheduleName: string) {
  try {
    const command = new DeleteScheduleCommand({ Name: scheduleName });
    await scheduler.send(command);
    console.log(`[EventBridge] Deleted: ${scheduleName}`);
  } catch (error: any) {
    if (error.name === "ResourceNotFoundException") {
      console.log(`[EventBridge] Already gone: ${scheduleName}`);
      return;
    }
    console.error(`[EventBridge] Delete failed: ${scheduleName}`, error);
    throw error;
  }
}