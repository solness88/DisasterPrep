// Note: expo-notifications is deliberately not used here. 
// Simply importing it was found to crash the app immediately on Android
// (Expo Go, SDK 57) — before any of its functions were even called.
// Since this is a simulated alert system (not a live emergency
// service), the alert content is instead shown as an in-app banner,
// which conveys the same information without depending on this
// unreliable native module.
 
export function getSimulatedAlertContent(alert) {
  return {
    title: `⚠️ ${alert.severity} Alert: ${alert.area}`,
    body: alert.description,
  };
}
 