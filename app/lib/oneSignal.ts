import OneSignal from "react-onesignal";

export async function initializeOneSignal(employeeId: string) {
  if (typeof window === "undefined") return; // Ensure it's running on the client-side

  await OneSignal.init({
    appId: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID!,
    safari_web_id: process.env.NEXT_PUBLIC_ONESIGNAL_SAFARI_ID!,
    allowLocalhostAsSecureOrigin: true, // For local testing
  });

  console.log("OneSignal initialized!");

  await OneSignal.Slidedown.promptPush(); // Show notification permission prompt

  const isSupported = await OneSignal.Notifications.isPushSupported();
  console.log("Notification Supported:", isSupported);

  if (isSupported) {
    const playerId = await OneSignal.Notifications.getUserId(); // ✅ Correct method
    console.log("OneSignal Player ID:", playerId);

    if (!playerId) {
      await OneSignal.login(employeeId); // ✅ Use `login()` to set External ID
      console.log("External ID set for OneSignal:", employeeId);
    }

    return playerId;
  }
}
