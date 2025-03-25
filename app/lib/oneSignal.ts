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

  const notificationStatus = await OneSignal.isPushNotificationsEnabled();
  console.log("Notification Enabled:", notificationStatus);

  if (notificationStatus) {
    const playerId = await OneSignal.getUserId(); // ✅ Correct way to get Player ID
    console.log("OneSignal Player ID:", playerId);

    if (!playerId) {
      await OneSignal.setExternalUserId(employeeId); // ✅ Set External ID if missing
      console.log("External ID set for OneSignal:", employeeId);
    }

    return playerId;
  }
}
