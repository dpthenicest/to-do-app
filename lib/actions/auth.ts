"use server";

import { redirect } from "next/navigation";
import {
  createSession,
  destroySession,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { query } from "@/lib/db";

export interface AuthState {
  error?: string;
}

const MIN_PASSWORD_LENGTH = 6;

export async function signupAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    return { error: "Please fill in both fields." };
  }
  if (username.length > 100) {
    return { error: "Email or username must be 100 characters or fewer." };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
    };
  }

  const passwordHash = await hashPassword(password);

  try {
    const result = await query<{ id: number }>(
      "INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id",
      [username, passwordHash],
    );
    const user = result.rows[0];
    await createSession(user.id);
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === "23505") {
      return { error: "That email or username is already registered." };
    }
    return { error: "Could not create your account. Please try again." };
  }

  redirect("/lists");
}

export async function loginAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    return { error: "Please fill in both fields." };
  }

  const result = await query<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM users WHERE username = $1",
    [username],
  );
  const user = result.rows[0];

  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return { error: "Invalid email/username or password." };
  }

  await createSession(user.id);
  redirect("/lists");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}
