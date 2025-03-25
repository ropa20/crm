import OneSignal from "react-onesignal";

export async function initializeOneSignal(employeeId: string) {
  if (typeof window === "undefined") return; // Ensure it's running on the client-side

  try {
    // ✅ Initialize OneSignal
    await OneSignal.init({
      appId: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID!,
      safari_web_id: process.env.NEXT_PUBLIC_ONESIGNAL_SAFARI_ID!,
      allowLocalhostAsSecureOrigin: true, // Allows testing locally
    });

    console.log("✅ OneSignal initialized!");

    // ✅ Ensure OneSignal is fully initialized before calling other methods
    await new Promise((resolve) => setTimeout(resolve, 1000)); // Small delay to allow initialization

    // ✅ Check if push notifications are supported
    const isSupported = await OneSignal.Notifications.isPushSupported();
    console.log("🔔 Push Notifications Supported:", isSupported);

    if (isSupported) {
      // ✅ Check if push notifications are enabled
      const isEnabled = await OneSignal.Notifications.isPushNotificationsEnabled();
      console.log("🔔 Push Notifications Enabled:", isEnabled);
    }

    // ✅ Get Player ID (Fix for getUserId)
    const playerId = await OneSignal.User.getId();
    console.log("✅ OneSignal Player ID:", playerId);

    // ✅ Set External ID (employee ID)
    if (playerId && employeeId) {
      await OneSignal.User.setExternalId(employeeId);
      console.log("✅ External User ID set:", employeeId);
    }

    return playerId;
  } catch (error) {
    console.error("❌ Error initializing OneSignal:", error);
  }
}
