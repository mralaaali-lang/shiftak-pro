export interface ValidationRule {
  test: (value: string) => boolean;
  message: string;
}

export function required(msg?: string): ValidationRule {
  return { test: (v) => v.trim().length > 0, message: msg || "هذا الحقل مطلوب" };
}

export function minLength(n: number, msg?: string): ValidationRule {
  return { test: (v) => v.trim().length >= n, message: msg || `يجب أن يحتوي على ${n} أحرف على الأقل` };
}

export function isPhone(msg?: string): ValidationRule {
  return {
    test: (v) => /^01[0-9]{9}$/.test(v.replace(/\s/g, "")),
    message: msg || "رقم الهاتف غير صحيح (يجب أن يبدأ بـ 01 ويتكون من 11 رقم)",
  };
}

export function isEmail(msg?: string): ValidationRule {
  return {
    test: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
    message: msg || "البريد الإلكتروني غير صحيح",
  };
}

export function isPositiveNumber(msg?: string): ValidationRule {
  return {
    test: (v) => /^\d+(\.\d+)?$/.test(v) && Number(v) > 0,
    message: msg || "يجب إدخال رقم موجب",
  };
}

export function maxNumber(max: number, msg?: string): ValidationRule {
  return {
    test: (v) => !v || Number(v) <= max,
    message: msg || `يجب أن لا يتجاوز ${max}`,
  };
}

export function validate(value: string, rules: ValidationRule[]): string | null {
  for (const rule of rules) {
    if (!rule.test(value)) return rule.message;
  }
  return null;
}

export function validateAll(
  fields: Record<string, { value: string; rules: ValidationRule[] }>
): Record<string, string | null> {
  const errors: Record<string, string | null> = {};
  for (const [key, { value, rules }] of Object.entries(fields)) {
    errors[key] = validate(value, rules);
  }
  return errors;
}

export function hasErrors(errors: Record<string, string | null>): boolean {
  return Object.values(errors).some((e) => e !== null);
}
