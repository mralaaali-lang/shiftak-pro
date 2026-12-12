// NOTE: This is a client-side fallback only.
// The authoritative role source is the server DB (profiles table via RLS).
// Never use this alone for authorization decisions.
const SUPER_ADMIN_EMAIL = import.meta.env.VITE_SUPER_ADMIN_EMAIL || "";

export function isSuperAdmin(email: string | null | undefined): boolean {
  return !!email && !!SUPER_ADMIN_EMAIL && email.toLowerCase().trim() === SUPER_ADMIN_EMAIL;
}
