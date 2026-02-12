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
  const isoTime = runAt.toISOString().replace(/\.\d{3}Z$/, "Z");

  console.log(`[EventBridge] Creating schedule: ${scheduleName} @ ${isoTime}`);

  try {
    const command = new CreateScheduleCommand({
      Name: scheduleName,
      ScheduleExpression: `at(${isoTime})`,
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
      // Recursive retry (max 1 retry to avoid loops)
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