import { Db, ObjectId } from "mongodb";
import { createOneTimeSchedule } from "./eventbridge";

/**
 * Reminder configuration
 * All offsets are calculated backward from classDateTime
 */
const REMINDERS = [
  { type: "SEVEN_DAYS",    offsetMs: 7 * 24 * 60 * 60 * 1000 },
  { type: "THREE_DAYS",    offsetMs: 3 * 24 * 60 * 60 * 1000 },
  { type: "TWENTY_FOUR_HOURS", offsetMs: 24 * 60 * 60 * 1000 },
  { type: "SIX_HOURS",     offsetMs: 6 * 60 * 60 * 1000 },
  { type: "FIVE_MINUTES",  offsetMs: 5 * 60 * 1000 },
];

export async function createReminders({
  db,
  bookingId,
  studentId,
  email,
  classDateTime,
}: {
  db: Db;
  bookingId: ObjectId;
  studentId: ObjectId;
  email: string;
  classDateTime: Date;
}) {
  console.log(`[createReminders] Starting for booking ${bookingId.toString()} • student ${studentId.toString()} • class at ${classDateTime.toISOString()}`);

  let successCount = 0;
  let skipCount = 0;
  let failCount = 0;

  for (const reminder of REMINDERS) {
    const reminderTime = new Date(classDateTime.getTime() - reminder.offsetMs);

    // Skip if already in past
    if (reminderTime.getTime() <= Date.now()) {
      console.log(`[createReminders] Skipping ${reminder.type} (past time)`);
      skipCount++;
      continue;
    }

    const scheduleName = `rem-booking-${bookingId.toString()}-${reminder.type}`;

    const payload = {
      bookingId: bookingId.toString(),
      reminderType: reminder.type,
      studentEmail: email,
      classTime: classDateTime.toISOString(),
    };

    try {
      await createOneTimeSchedule(scheduleName, reminderTime, payload);

      // Store in DB – use upsert to avoid duplicates if retried
    await db.collection("reminder_schedules").updateOne(
  { scheduleName },
  {
    $setOnInsert: {
      bookingId,
      studentId,
      email,
      reminderType: reminder.type,
      reminderAt: reminderTime,                    // Date object (local)
      reminderAtLocal: reminderTime.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }), // string for debug
      classDateTime,
      classDateTimeLocal: classDateTime.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
      status: "SCHEDULED",
      createdAt: new Date(),
    },
    $set: {
      updatedAt: new Date(),
      lastAttempt: new Date(),
    }
  },
  { upsert: true }
);

      console.log(`[createReminders] SUCCESS → ${reminder.type} at ${reminderTime.toISOString()} • schedule: ${scheduleName}`);
      successCount++;
    } catch (err: any) {
      console.error(`[createReminders] FAILED → ${reminder.type} • schedule: ${scheduleName}`, {
        errorName: err.name,
        errorMessage: err.message,
        stack: err.stack?.slice(0, 300)
      });
      failCount++;
    }
  }

  console.log(`[createReminders] Finished: ${successCount} scheduled, ${skipCount} skipped, ${failCount} failed`);
}