import CryptoJS from "crypto-js";
import { getSafeUUID } from "./uuid";

const SALT_PREFIX = "dh-sk-v1-";

let _cachedUserId = "";
let _cachedSessionToken = "";

export function setCryptoUserId(id: string) {
  _cachedUserId = id;
}

export function setCryptoSessionToken(token: string) {
  _cachedSessionToken = token;
}

function getSecret(): string {
  return _cachedSessionToken || _cachedUserId || "";
}

function getSalt(storedSalt?: string): string {
  const idPart = _cachedUserId ? _cachedUserId.slice(-8) : "anonymous";
  return storedSalt || (SALT_PREFIX + idPart + "-" + getSafeUUID().slice(0, 8));
}

function deriveKey(secret: string, salt: string): string {
  return CryptoJS.PBKDF2(secret, salt, {
    keySize: 256 / 32,
    iterations: 10000,
  }).toString();
}

export function encrypt(data: string): string {
  const secret = getSecret();
  if (!secret) return data;
  const salt = getSalt();
  const key = deriveKey(secret, salt);
  const encrypted = CryptoJS.AES.encrypt(data, key).toString();
  return salt + ":" + encrypted;
}

export function decrypt(cipher: string): string {
  try {
    const secret = getSecret();
    if (!secret) return cipher;
    const colonIdx = cipher.indexOf(":");
    if (colonIdx < 0) return cipher;
    const salt = cipher.slice(0, colonIdx);
    const payload = cipher.slice(colonIdx + 1);
    const key = deriveKey(secret, salt);
    const bytes = CryptoJS.AES.decrypt(payload, key);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch {
    return "";
  }
}
