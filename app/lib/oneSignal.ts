import OneSignal from "react-onesignal";

export async function initializeOneSignal(employeeId: string) {
  try {
    console.log("🔄 Initializing OneSignal...");

    if (!OneSignal) {
      console.error("❌ OneSignal SDK not loaded.");
      return;
    }

    console.log("📢 OneSignal object exists. Proceeding with initialization...");

    await OneSignal.init({
      appId: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID,
      allowLocalhostAsSecureOrigin: true, // Ensure localhost works
    });

    console.log("✅ OneSignal initialized!");

    // Wait for OneSignal to be ready before accessing User API
    await OneSignal.isPushNotificationsEnabled();

    // Ensure OneSignal.User exists
    if (!OneSignal.User) {
      console.error("❌ OneSignal.User is undefined.");
      return;
    }

    // Get Player ID
    const playerId = await OneSignal.User.PushSubscription.getId();
    if (!playerId) {
      console.log("⚠️ No Player ID found.");
      return;
    }

    console.log("📌 OneSignal Player ID:", playerId);

    // Send playerId to backend
    await fetch("/api/store-playerId", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employeeId, playerId }),
    });

  } catch (error) {
    console.error("❌ Error initializing OneSignal:", error);
  }
}
