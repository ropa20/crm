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
  // Use toLocaleString to get local time string in IST format
  const localTime = runAt.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });

  // Format to YYYY-MM-DDTHH:mm:ss
  const [datePart, timePart] = localTime.split(', ');
  const [day, month, year] = datePart.split('/');
  const isoTime = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T${timePart}`;

  console.log(`[EventBridge] Creating schedule: ${scheduleName} @ ${isoTime} (local IST)`);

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