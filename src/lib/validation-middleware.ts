import { z } from "zod";

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; error: ValidationError };

export type ValidationError = {
  message: string;
  fields: Record<string, string>;
};

function formatZodError(err: z.ZodError): ValidationError {
  const fields: Record<string, string> = {};
  for (const issue of err.issues) {
    const path = issue.path.join(".");
    if (!fields[path]) {
      fields[path] = issue.message;
    }
  }
  return {
    message: fields[Object.keys(fields)[0]] || "بيانات غير صحيحة",
    fields,
  };
}

export function validate<T>(schema: z.ZodSchema<T>, input: unknown): ValidationResult<T> {
  const result = schema.safeParse(input);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, error: formatZodError(result.error) };
}

export function validateAsync<T>(
  schema: z.ZodSchema<T>,
  input: unknown,
): Promise<ValidationResult<T>> {
  return schema.safeParseAsync(input).then((result) => {
    if (result.success) {
      return { success: true, data: result.data };
    }
    return { success: false, error: formatZodError(result.error) };
  });
}

export function validateOrThrow<T>(schema: z.ZodSchema<T>, input: unknown): T {
  return schema.parse(input);
}

export function getFieldError(error: ValidationError | null, field: string): string | undefined {
  return error?.fields[field];
}

export function firstFieldError(error: ValidationError | null): string | undefined {
  if (!error) return undefined;
  const keys = Object.keys(error.fields);
  return keys.length > 0 ? error.fields[keys[0]] : undefined;
}
