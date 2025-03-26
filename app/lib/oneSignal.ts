"use client";

export async function initializeOneSignal(employeeId: string) {
  if (typeof window === "undefined") {
    console.warn("🚫 OneSignal cannot initialize on the server.");
    return;
  }

  console.log("🔄 Initializing OneSignal...");

  try {
    if (!window.OneSignal) {
      console.error("❌ OneSignal SDK not loaded.");
      return;
    }

    console.log("📢 OneSignal object exists. Proceeding with initialization...");

    await window.OneSignal.init({
      //@ts-ignore
      appId: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID, notifyButton: { enable: true },
    });

    console.log("✅ OneSignal initialized!");
    
    //@ts-ignore
    const playerId = await window.OneSignal.getUserId();
    if (!playerId) {
      console.warn("⚠️ No Player ID found.");
      return;
    }

    console.log("📌 OneSignal Player ID:", playerId);

    await fetch("/api/store-playerId", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employeeId, playerId }),
    });

  } catch (error) {
    console.error("❌ Error initializing OneSignal:", error);
  }
}
