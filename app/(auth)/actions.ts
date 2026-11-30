"use server";

import { redirect } from "next/navigation";
import { registerStaff, signIn } from "@/app/actions/auth";

/** Failure state returned to the form: the error code plus the non-secret values to keep. Never the password. */
export type LoginState = { code?: string; email?: string } | null;
export type RegisterState = { code?: string; displayName?: string; email?: string } | null;

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function submitLogin(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const result = await signIn(formData);
  if (!result.ok) return { code: result.code, email: text(formData, "email") };
  redirect("/");
}

export async function submitRegistration(_previous: RegisterState, formData: FormData): Promise<RegisterState> {
  const result = await registerStaff(formData);
  if (!result.ok) return { code: result.code, displayName: text(formData, "displayName"), email: text(formData, "email") };
  redirect("/login?registered=1");
}
