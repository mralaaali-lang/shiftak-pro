const REQUIRED_VARS = [
  "VITE_SUPABASE_URL",
  "VITE_SUPABASE_ANON_KEY",
] as const;

const OPTIONAL_VARS = [
  "VITE_SUPER_ADMIN_EMAIL",
  "VITE_SENTRY_DSN",
  "VITE_ADMIN_VODAFONE_CASH",
  "VITE_ADMIN_INSTAPAY",
] as const;

export function checkConfig(): void {
  if (typeof import.meta.env === "undefined") return;
  for (const key of REQUIRED_VARS) {
    if (!import.meta.env[key]) {
      console.warn(`[Config] Missing required env var: ${key}`);
    }
  }
  for (const key of OPTIONAL_VARS) {
    if (!import.meta.env[key]) {
      console.info(`[Config] Optional env var not set: ${key}`);
    }
  }
}
