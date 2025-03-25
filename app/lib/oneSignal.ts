import OneSignal from "react-onesignal";

export async function initializeOneSignal(employeeId: string) {
  if (typeof window === "undefined") return; // Ensure client-side execution

  try {
    console.log("🔄 Initializing OneSignal...");

    // ✅ Initialize OneSignal
    await OneSignal.init({
      appId: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID!,
      safari_web_id: process.env.NEXT_PUBLIC_ONESIGNAL_SAFARI_ID!,
      allowLocalhostAsSecureOrigin: true,
    });

    console.log("✅ OneSignal initialized!");

    // ✅ Check if push notifications are supported
    if (!OneSignal.Notifications.isPushSupported()) {
      console.warn("⚠️ Push notifications are not supported on this device.");
      return;
    }

    // ✅ Request push notification permission
    const permission = await OneSignal.Notifications.permissionNative;
    console.log("🔔 Push Notification Permission:", permission);

    if (permission !== "granted") {
      await OneSignal.Notifications.requestPermission();
      console.log("✅ User granted permission!");
    }

    // ✅ Get User ID (Corrected Method)
    const userId = await OneSignal.getUserId();
    console.log("✅ OneSignal User ID:", userId);

    // ✅ Set External ID (employee ID)
    if (userId && employeeId) {
      await OneSignal.setExternalUserId(employeeId);
      console.log("✅ External User ID set:", employeeId);
    }
  } catch (error) {
    console.error("❌ Error initializing OneSignal:", error);
  }
}
