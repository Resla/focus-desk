function canUseNotifications() {
  return "Notification" in window;
}

function notificationPermission() {
  if (!canUseNotifications()) return "unsupported";
  return Notification.permission;
}

async function requestNotificationPermission() {
  if (!canUseNotifications()) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;

  const result = await Notification.requestPermission();
  return result === "granted";
}

function notifySessionComplete(mode, label) {
  if (!canUseNotifications() || Notification.permission !== "granted") return;

  const isFocus = mode === "focus";
  const title = isFocus ? "Focus complete!" : "Break complete!";
  let body = isFocus ? "Time for a break." : "Ready for another focus block.";

  if (isFocus && label) {
    body = `${label} — ${body}`;
  }

  new Notification(title, { body, icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='40' fill='%232d6a4f'/></svg>" });
}
