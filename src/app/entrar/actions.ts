"use server";

import { redirect } from "next/navigation";
import { loginWithPin } from "@/lib/auth";

export type LoginState = { error?: string };

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const pin = String(form.get("pin") ?? "").trim();
  const device = String(form.get("device") ?? "");
  const next = String(form.get("next") ?? "");
  if (!pin) return { error: "Digite o PIN." };
  const result = await loginWithPin(pin, device);
  if (!result.ok) return { error: result.error };
  redirect(next.startsWith("/voluntario") ? next : "/voluntario");
}
