import DOMPurify from "dompurify";

export function sanitizeInput(input: string): string {
  return DOMPurify.sanitize(input, { ALLOWED_TAGS: [] });
}

export function sanitizePhone(phone: string): string {
  return phone.replace(/[^0-9]/g, "").slice(0, 11);
}

export function sanitizeEmail(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9@._-]/g, "");
}

export function sanitizeName(name: string): string {
  return DOMPurify.sanitize(name.trim().replace(/<[^>]*>/g, ""), { ALLOWED_TAGS: [] });
}
