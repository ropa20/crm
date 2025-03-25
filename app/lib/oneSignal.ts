import OneSignal from "react-onesignal";

export async function initializeOneSignal(employeeId: string) {
  if (typeof window === "undefined") return; // Ensure it's client-side

  try {
    // ✅ Initialize OneSignal
    await OneSignal.init({
      appId: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID!,
      safari_web_id: process.env.NEXT_PUBLIC_ONESIGNAL_SAFARI_ID!,
      allowLocalhostAsSecureOrigin: true, // Allows testing locally
    });

    console.log("✅ OneSignal initialized!");

    // ✅ Ensure OneSignal is ready
    await OneSignal.isPushNotificationsSupported();
    
    // ✅ Enable push notifications (ask permission)
    const isSubscribed = await OneSignal.Notifications.isPushNotificationsEnabled();
    console.log("🔔 Push Notifications Enabled:", isSubscribed);

    if (!isSubscribed) {
      await OneSignal.Notifications.requestPermission();
      console.log("✅ User granted permission!");
    }

    // ✅ Get Player ID
    const playerId = await OneSignal.User.getId();
    console.log("✅ OneSignal Player ID:", playerId);

    // ✅ Set External ID (employee ID)
    if (playerId && employeeId) {
      await OneSignal.User.setExternalId(employeeId);
      console.log("✅ External User ID set:", employeeId);
    }
  } catch (error) {
    console.error("❌ Error initializing OneSignal:", error);
  }
}
