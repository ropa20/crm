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

    // ✅ Wait until OneSignal is fully ready
    await OneSignal.once("subscriptionChange", async () => {
      console.log("🔔 Subscription status changed!");

      // ✅ Check if push notifications are supported
      const isSupported = await OneSignal.isPushNotificationsSupported();
      console.log("🔔 Push Notifications Supported:", isSupported);

      if (isSupported) {
        // ✅ Ensure OneSignal is initialized before calling
        const isEnabled = await OneSignal.Notification.isPushNotificationsEnabled();
        console.log("🔔 Push Notifications Enabled:", isEnabled);
      }

      // ✅ Get Player ID
      const playerId = await OneSignal.User.getId();
      console.log("✅ OneSignal Player ID:", playerId);

      // ✅ Set External ID (employee ID)
      if (playerId && employeeId) {
        await OneSignal.User.setExternalId(employeeId);
        console.log("✅ External User ID set:", employeeId);
      }
    });
  } catch (error) {
    console.error("❌ Error initializing OneSignal:", error);
  }
}
