import { PushNotifications, type ActionPerformed, type PushNotificationSchema } from "@capacitor/push-notifications";
import { getItem, setItem } from "../services/storage.service";
import { syncToCloud } from "../api/supabase-storage";
import { logger } from "../lib/logger";

const PUSH_TOKEN_KEY = "push_token";

let _pushToken: string | null = getItem<string | null>(PUSH_TOKEN_KEY, null);

export function getPushToken(): string | null {
  return _pushToken;
}

async function uploadTokenToServer(token: string): Promise<void> {
  try {
    await syncToCloud("pushToken", { token });
  } catch (e) { logger.error("uploadTokenToServer", "sync failed", e); }
}

export async function registerPushNotifications(): Promise<void> {
  try {
    let permStatus = await PushNotifications.checkPermissions();
    if (permStatus.receive === "prompt") {
      permStatus = await PushNotifications.requestPermissions();
    }
    if (permStatus.receive !== "granted") return;

    await PushNotifications.register();

    PushNotifications.addListener("registration", (token: { value: string }) => {
      _pushToken = token.value;
      setItem(PUSH_TOKEN_KEY, token.value);
      uploadTokenToServer(token.value);
    });

    PushNotifications.addListener("registrationError", () => {
      _pushToken = null;
      setItem(PUSH_TOKEN_KEY, null);
    });

    PushNotifications.addListener("pushNotificationReceived", (_notification: PushNotificationSchema) => {
      logger.info("Push received", JSON.stringify({ data: _notification.data }));
    });

    PushNotifications.addListener("pushNotificationActionPerformed", (_action: ActionPerformed) => {
      logger.info("Push action", JSON.stringify({ actionId: _action.actionId }));
    });
  } catch (e) { logger.error("registerPushNotifications", "Failed", e); }
}

export async function unregisterPushNotifications(): Promise<void> {
  try {
    await PushNotifications.unregister();
    _pushToken = null;
    setItem(PUSH_TOKEN_KEY, null);
  } catch (e) { logger.error("unregisterPushNotifications", "Failed", e); }
}
