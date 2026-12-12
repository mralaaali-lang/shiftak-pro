import { useCallback, useEffect, useRef, useState } from "react";

const NOTIF_PERM_KEY = "dh_notif_permission";

export const usePushNotifications = () => {
  const swReady = useRef(false);
  const [permitted, setPermitted] = useState(false);

  useEffect(() => {
    if ("Notification" in window) {
      setPermitted(Notification.permission === "granted");
    }
  }, []);

  useEffect(() => {
    if ("serviceWorker" in navigator && "Notification" in window) {
      navigator.serviceWorker.ready.then(() => {
        swReady.current = true;
      });
    }
  }, []);

  const requestPermission = useCallback(async () => {
    if (!("Notification" in window)) return false;
    if (Notification.permission === "granted") { setPermitted(true); return true; }
    const result = await Notification.requestPermission();
    const granted = result === "granted";
    if (granted) {
      localStorage.setItem(NOTIF_PERM_KEY, "granted");
      setPermitted(true);
    }
    return granted;
  }, []);

  const sendNotification = useCallback(
    (title: string, options?: NotificationOptions) => {
      if (!("Notification" in window)) return;
      if (Notification.permission !== "granted") return;
      if (swReady.current) {
        navigator.serviceWorker.ready.then((reg) => {
          reg.showNotification(title, options);
        });
      } else {
        new Notification(title, options);
      }
    },
    []
  );

  return { requestPermission, sendNotification, permitted };
};
