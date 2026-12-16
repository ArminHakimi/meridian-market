import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getStaffEmail } from "@/lib/server/staff-auth";
import { isSupabaseConfigured, supabaseRequest } from "@/lib/server/supabase";

type ReturnRequestRow = {
  id: string;
  order_number: string;
  customer_email: string;
  reason: string;
  order_status: string;
  items: { productName: string; quantity: number; unitPrice: number }[];
  created_at: string;
  status: "pending" | "approved" | "rejected";
  decision_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
};

async function authorizeStaff() {
  const email = await getStaffEmail();
  if (!email) {
    return {
      email: null,
      response: NextResponse.json({ error: "Staff sign-in is required." }, { status: 401 }),
    };
  }
  return { email, response: null };
}

export async function GET() {
  await cookies();
  try {
    const { response: authResponse } = await authorizeStaff();
    if (authResponse) return authResponse;

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
    }

    const requests = await supabaseRequest<ReturnRequestRow[]>(
      "return_requests?select=id,order_number,customer_email,reason,order_status,items,created_at,status,decision_note,reviewed_by,reviewed_at&status=eq.pending&order=created_at.asc&limit=100",
    );
    return NextResponse.json({ requests });
  } catch (error) {
    console.error("Could not load return requests.", error);
    return NextResponse.json(
      { error: "Could not load return requests." },
      { status: 502 },
    );
  }
}
