import { getSupabaseClient, getSupabaseUrl } from "../lib/supabaseClient";
import { getItem, setItem } from "../services/storage.service";

const CURRENT_VERSION = "1.0.0";
const VERSION_KEY = "app_version";
const OTA_BUCKET = "app-updates";
const OTA_FILE = "dist.zip";

export interface OtaUpdateResult {
  available: boolean;
  latestVersion: string;
  downloadUrl?: string;
}

export async function checkForLiveUpdates(): Promise<OtaUpdateResult> {
  const sb = getSupabaseClient();
  if (!sb) return { available: false, latestVersion: CURRENT_VERSION };

  try {
    const { data, error } = await sb
      .from("admin_config")
      .select("latest_web_version, ota_dist_url")
      .maybeSingle();

    if (error || !data) {
      return { available: false, latestVersion: CURRENT_VERSION };
    }

    const latestVersion = data.latest_web_version as string;
    const currentVersion = getItem(VERSION_KEY, CURRENT_VERSION);

    if (latestVersion !== currentVersion) {
      const downloadUrl = data.ota_dist_url as string || `${getSupabaseUrl()}/storage/v1/object/public/${OTA_BUCKET}/${OTA_FILE}`;
      return { available: true, latestVersion, downloadUrl };
    }

    return { available: false, latestVersion: CURRENT_VERSION };
  } catch {
    return { available: false, latestVersion: CURRENT_VERSION };
  }
}

export async function applyLiveUpdate(downloadUrl: string): Promise<boolean> {
  try {
    const { Filesystem, Directory } = await import("@capacitor/filesystem");
    const { Capacitor } = await import("@capacitor/core");
    if (Capacitor.isNativePlatform()) {
      const result = await Filesystem.downloadFile({
        url: downloadUrl,
        path: OTA_FILE,
        directory: Directory.Cache,
      });
      if (result.uri) {
        if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
          const registration = await navigator.serviceWorker.ready;
          await registration.update();
        }
        window.location.reload();
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

export function setCurrentVersion(version: string): void {
  setItem(VERSION_KEY, version);
}

export async function refreshApp(): Promise<void> {
  if ("serviceWorker" in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    for (const reg of registrations) {
      await reg.update();
    }
  }
  window.location.reload();
}
