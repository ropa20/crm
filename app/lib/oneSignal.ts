import OneSignal from "react-onesignal";

export async function initializeOneSignal(employeeId: string) {
  if (typeof window === "undefined") return; // Prevent SSR issues

  await OneSignal.init({
    appId: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID!,
    safari_web_id: process.env.NEXT_PUBLIC_ONESIGNAL_SAFARI_ID!,
    allowLocalhostAsSecureOrigin: true, // For local testing
  });

  console.log("OneSignal initialized!");

  await OneSignal.Slidedown.promptPush(); // Show permission prompt

  // **Fix: Correct API to check if notifications are enabled**
  const notificationStatus = await OneSignal.Notifications.isPushSupported();
  console.log("Notification Supported:", notificationStatus);

  if (notificationStatus) {
    const playerId = await OneSignal.User.getExternalId(); // ✅ Correct method
    console.log("OneSignal Player ID:", playerId);

    if (playerId) {
      // Send playerId to backend
      await fetch("/api/store-playerId", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId, playerId }),
      });
    }

    return playerId;
  }
}
