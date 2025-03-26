"use client"; // Ensure this runs only in the browser

import OneSignal from "react-onesignal";

export async function initializeOneSignal(employeeId: string) {
  if (typeof window === "undefined") return;

  try {
    console.log("🔄 Initializing OneSignal...");

    // Initialize OneSignal with your app ID and options.
    await OneSignal.init({
      appId: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID,
      allowLocalhostAsSecureOrigin: true,
      notifyButton: {
        enable: true,
        autoPrompt: true,
      },
    });
    console.log("✅ OneSignal initialized!");

    // Delay a bit to ensure SDK settles (3 seconds recommended)
    await new Promise((resolve) => setTimeout(resolve, 3000));

    // Retrieve the player ID
    const userId = await OneSignal.getUserId();
    if (!userId) {
      console.warn("⚠️ No Player ID found. Make sure the user allows notifications.");
      return;
    }
    console.log("📌 OneSignal Player ID:", userId);

    // Optionally, set the employee's external user ID for targeting
    await OneSignal.setExternalUserId(employeeId);
    console.log("✅ External User ID set to:", employeeId);

    // Send playerId to your backend to store with the employee record if needed:
    await fetch("/api/store-playerId", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employeeId, playerId: userId }),
    });
  } catch (error) {
    console.error("❌ Error initializing OneSignal:", error);
  }
}

// Additional helper to get the current player ID if needed:
export async function getPlayerId(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    const id = await OneSignal.getUserId();
    return id || null;
  } catch (error) {
    console.error("Error fetching OneSignal User ID:", error);
    return null;
  }
}
