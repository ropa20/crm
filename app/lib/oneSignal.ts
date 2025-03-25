import OneSignal from "react-onesignal";

export async function initializeOneSignal(employeeId: string) {
  if (typeof window === "undefined") return; // Ensure it runs only on the client

  try {
    // ✅ Initialize OneSignal
    await OneSignal.init({
      appId: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID!,
      safari_web_id: process.env.NEXT_PUBLIC_ONESIGNAL_SAFARI_ID!,
      allowLocalhostAsSecureOrigin: true, // For local testing
    });

    console.log("✅ OneSignal initialized!");

    // ✅ Ensure OneSignal is fully ready
    await OneSignal.waitUntil(() => OneSignal.isPushNotificationsEnabled !== undefined);

    // ✅ Check if notifications are enabled (Fixes `isPushNotificationsEnabled` error)
    const isEnabled = await OneSignal.Notifications.isPushSupported();
    console.log("🔔 Push Notifications Supported:", isEnabled);

    // ✅ Get Player ID
    const playerId = await OneSignal.getUserId();
    console.log("✅ OneSignal Player ID:", playerId);

    // ✅ Set External ID (employee ID)
    if (playerId && employeeId) {
      await OneSignal.setExternalUserId(employeeId);
      console.log("✅ External User ID set:", employeeId);
    }

    return playerId;
  } catch (error) {
    console.error("❌ Error initializing OneSignal:", error);
  }
}
