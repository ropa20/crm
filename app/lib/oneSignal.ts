import OneSignal from "react-onesignal";

export async function initializeOneSignal() {
  await OneSignal.init({ appId: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID! });
  //@ts-ignore
  await OneSignal.showSlidedownPrompt();
}
