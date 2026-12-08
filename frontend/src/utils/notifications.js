export const NOTIFY_EVENT = "ss_notifications_updated";

const emitUpdate = () => {
  window.dispatchEvent(new Event(NOTIFY_EVENT));
};

export const addNotification = (message, type = "info") => {
  const existing = JSON.parse(localStorage.getItem("ss_notifications")) || [];
  const notification = {
    id: Date.now(),
    message,
    type, // "info" | "success" | "warning" | "error"
    date: new Date().toISOString(),
    read: false,
  };
  localStorage.setItem(
    "ss_notifications",
    JSON.stringify([notification, ...existing].slice(0, 50)) // cap at 50
  );
  emitUpdate();
};

export const getNotifications = () =>
  JSON.parse(localStorage.getItem("ss_notifications")) || [];

export const markRead = (id) => {
  const updated = getNotifications().map((n) =>
    n.id === id ? { ...n, read: true } : n
  );
  localStorage.setItem("ss_notifications", JSON.stringify(updated));
  emitUpdate();
};

export const markAllRead = () => {
  const notifications = getNotifications();
  if (!notifications.some((n) => !n.read)) return;
  const updated = notifications.map((n) => (n.read ? n : { ...n, read: true }));
  localStorage.setItem("ss_notifications", JSON.stringify(updated));
  emitUpdate();
};

export const clearNotifications = () => {
  localStorage.removeItem("ss_notifications");
  emitUpdate();
};
