import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCustomerIdentity } from "@/lib/server/customer-auth";
import { readJsonBody } from "@/lib/server/http";
import { isSupabaseConfigured, supabaseRequest } from "@/lib/server/supabase";

type CustomerProfile = {
  customer_name: string;
  shipping_address: string;
};

function isCustomerProfile(value: unknown): value is CustomerProfile {
  if (!value || typeof value !== "object") return false;
  const profile = value as Record<string, unknown>;
  return (
    typeof profile.customer_name === "string" &&
    profile.customer_name.trim().length >= 2 &&
    profile.customer_name.trim().length <= 100 &&
    typeof profile.shipping_address === "string" &&
    profile.shipping_address.trim().length >= 8 &&
    profile.shipping_address.trim().length <= 500
  );
}

export async function GET() {
  await cookies();
  try {
    const customer = await getCustomerIdentity();
    if (!customer) {
      return NextResponse.json({ error: "Sign in to view your profile." }, { status: 401 });
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
    }

    const profiles = await supabaseRequest<CustomerProfile[]>(
      `customer_profiles?select=customer_name,shipping_address&customer_id=eq.${customer.id}&limit=1`,
    );
    return NextResponse.json({
      email: customer.email,
      profile: profiles[0] ?? null,
    });
  } catch (error) {
    console.error("Could not load customer profile.", error);
    return NextResponse.json(
      { error: "Could not load your profile. Please try again later." },
      { status: 502 },
    );
  }
}

export async function PUT(request: Request) {
  await cookies();
  try {
    const customer = await getCustomerIdentity();
    if (!customer) {
      return NextResponse.json({ error: "Sign in to update your profile." }, { status: 401 });
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
    }

    const parsedBody = await readJsonBody(request);
    if (!parsedBody.ok) return parsedBody.response;
    const input = parsedBody.body;

    if (!isCustomerProfile(input)) {
      return NextResponse.json(
        { error: "Provide a name and delivery address to save your profile." },
        { status: 400 },
      );
    }

    const [profile] = await supabaseRequest<CustomerProfile[]>(
      "customer_profiles?on_conflict=customer_id",
      {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify({
          customer_id: customer.id,
          customer_name: input.customer_name.trim(),
          shipping_address: input.shipping_address.trim(),
          updated_at: new Date().toISOString(),
        }),
      },
    );

    if (!profile) throw new Error("Profile save returned no profile.");
    return NextResponse.json({ profile });
  } catch (error) {
    console.error("Could not save customer profile.", error);
    return NextResponse.json(
      { error: "Could not save your profile. Please try again later." },
      { status: 502 },
    );
  }
}
