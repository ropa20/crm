import OneSignal from "react-onesignal";

export async function initializeOneSignal(employeeId: string) {
  if (typeof window === "undefined") return;

  await OneSignal.init({
    appId: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID!,
    safari_web_id: process.env.NEXT_PUBLIC_ONESIGNAL_SAFARI_ID!,
    allowLocalhostAsSecureOrigin: true,
  });

  console.log("OneSignal initialized!");

  await OneSignal.Slidedown.promptPush();

  if (await OneSignal.Notifications.isPushSupported()) {
    const playerId = await OneSignal.User.getId(); // ✅ Get correct OneSignal Player ID
    console.log("OneSignal Player ID:", playerId);

    if (playerId) {
      // ✅ Store the playerId in the backend with employeeId
      await fetch("/api/store-playerId", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId, playerId }),
      });
    }
  }
}
