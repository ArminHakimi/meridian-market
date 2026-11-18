import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const requestedPath = searchParams.get("next");
  const nextPath =
    requestedPath?.startsWith("/") && !requestedPath.startsWith("//")
      ? requestedPath
      : "/account";
  const loginPath = nextPath.startsWith("/staff/") ? "/staff/login" : "/account";
  if (!code) {
    return NextResponse.redirect(new URL(`${loginPath}?error=callback`, origin));
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error("Auth callback failed.", error);
    return NextResponse.redirect(new URL(`${loginPath}?error=callback`, origin));
  }

  return NextResponse.redirect(new URL(nextPath, origin));
}
