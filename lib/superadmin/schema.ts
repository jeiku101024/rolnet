import { z } from "zod";

// Feature 035: the Add account form. The password rule is the clarified one: at least 8 characters, nothing else.
export const accountRoles = ["owner", "staff"] as const;

export const createAccountSchema = z.object({
  displayName: z.string().trim().min(1, "Enter the person's full name.").max(120, "Use 120 characters or fewer."),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  password: z.string().min(8, "Use at least 8 characters."),
  role: z.enum(accountRoles, "Choose Owner or Staff.").default("staff"),
});

export type CreateAccountInput = z.infer<typeof createAccountSchema>;

/** Field name → messages, the shape ActionFailure.fieldErrors carries. */
export function fieldErrorsFrom(error: z.ZodError) {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const name = String(issue.path[0] ?? "form");
    (fieldErrors[name] ??= []).push(issue.message);
  }
  return fieldErrors;
}
