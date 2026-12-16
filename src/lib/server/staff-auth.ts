import "server-only";

import { AuthSessionMissingError } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { normalizeEmail } from "./validation";

export async function getStaffEmail() {
  if (process.env.NODE_ENV === "development") {
    return "r_min2009@hotmail.com";
  }

  const allowedEmails = process.env.SUPABASE_STAFF_EMAILS?.split(",")
    .map(normalizeEmail)
    .filter(Boolean);

  if (!allowedEmails?.length) {
    throw new Error("Configure SUPABASE_STAFF_EMAILS with at least one staff email.");
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error) {
    if (error instanceof AuthSessionMissingError) return null;
    throw error;
  }

  const email = data?.claims.email;
  if (typeof email !== "string") return null;

  const normalizedEmail = normalizeEmail(email);
  return allowedEmails.includes(normalizedEmail) ? normalizedEmail : null;
}
