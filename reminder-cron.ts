import cron from "node-cron";
import clientPromise from "./app/lib/mongodb";
import fetch from "node-fetch"; // Install with: npm install node-fetch@2

const sendReminderNotification = async () => {
  try {
    console.log("🔍 Checking for due reminders...");
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const now = new Date();

    // Fetch reminders that are due but NOT sent
    const reminders = await db.collection("reminders").find({
      time: { $lte: now },  // Find reminders where time <= now
      sent: { $ne: true },  // Only fetch reminders that haven't been sent
    }).toArray();

    for (const reminder of reminders) {
      console.log(`⏰ Sending reminder: ${reminder.message}`);

      // Call the API route that sends push notifications
      const response = await fetch("https://europass-admin.vercel.app/api/oneSignal/send-notification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: reminder.employeeId,
          message: reminder.message,
          title: "Reminder Alert",
        }),
      });

      if (response.ok) {
        // Mark reminder as sent
        await db.collection("reminders").updateOne({ _id: reminder._id }, { $set: { sent: true } });
        console.log(`✅ Reminder ${reminder._id} sent successfully.`);
      } else {
        console.error(`❌ Error sending reminder ${reminder._id}:`, await response.text());
      }
    }
  } catch (error) {
    console.error("🚨 Error in reminder cron job:", error);
  }
};

// Run every minute
cron.schedule("* * * * *", () => {
  console.log("🔄 Running Reminder Cron Job...");
  sendReminderNotification();
});

console.log("✅ Reminder cron job initialized.");
