import "server-only";

import { AuthSessionMissingError } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type CustomerIdentity = {
  id: string;
  email: string;
};

export async function getCustomerIdentity(): Promise<CustomerIdentity | null> {
  if (process.env.NODE_ENV === "development") {
    return {
      id: "46ae3c0a-182b-4065-a497-c67f95056959",
      email: "armin.hakimi006@gmail.com",
    };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url && !key) return null;
  if (!url || !key) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be configured together.",
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error) {
    if (error instanceof AuthSessionMissingError) return null;
    throw error;
  }

  const id = data?.claims.sub;
  const email = data?.claims.email;
  if (
    typeof id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) ||
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return null;
  }

  return { id, email: email.toLowerCase() };
}
