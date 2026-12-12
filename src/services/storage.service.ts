import { getStorageBackend } from "../lib/storage-backend";

export function getItem<T>(key: string, fallback: T): T {
  return getStorageBackend().get(key, fallback);
}

export function setItem<T>(key: string, data: T): void {
  getStorageBackend().set(key, data);
}

export function removeItem(key: string): void {
  getStorageBackend().remove(key);
}
