import { Db, ObjectId } from "mongodb";
import { createOneTimeSchedule } from "./eventbridge";

const REMINDERS = [
  { type: "TEN_DAYS", offsetMs: 10 * 24 * 60 * 60 * 1000 },
  { type: "ONE_HOUR", offsetMs: 60 * 60 * 1000 },
  { type: "TEN_MINUTES", offsetMs: 10 * 60 * 1000 },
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
  for (const reminder of REMINDERS) {
    const reminderTime = new Date(
      classDateTime.getTime() - reminder.offsetMs
    );

    const payload = {
      bookingId: bookingId.toString(),
      reminderType: reminder.type, // ✅ FIX
    };

    await createOneTimeSchedule(
      `booking-${bookingId}-${reminder.type}`,
      reminderTime,
      payload
    );

    await db.collection("reminder_schedules").insertOne({
      bookingId,
      studentId,
      email,
      reminderType: reminder.type,
      reminderAt: reminderTime,
      status: "SCHEDULED",
      createdAt: new Date(),
    });
  }
}
