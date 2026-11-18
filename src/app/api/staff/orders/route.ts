import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getStaffEmail } from "@/lib/server/staff-auth";
import { isSupabaseConfigured, supabaseRequest } from "@/lib/server/supabase";

type StaffOrderRow = {
  order_number: string;
  customer_name: string;
  customer_email: string;
  shipping_address: string;
  status: string;
  tracking_number: string | null;
  estimated_delivery: string | null;
  subtotal: number;
  shipping_fee: number;
  created_at: string;
  order_items: {
    product_name: string;
    quantity: number;
    unit_price: number;
  }[];
};

const PAGE_SIZE = 500;

export async function GET() {
  await cookies();
  try {
    const staffEmail = await getStaffEmail();
    if (!staffEmail) {
      return NextResponse.json({ error: "Staff sign-in is required." }, { status: 401 });
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
    }

    const orders: StaffOrderRow[] = [];
    for (let start = 0; ; start += PAGE_SIZE) {
      const page = await supabaseRequest<StaffOrderRow[]>(
        "orders?select=order_number,customer_name,customer_email,shipping_address,status,tracking_number,estimated_delivery,subtotal,shipping_fee,created_at,order_items(product_name,quantity,unit_price)&order=created_at.desc,id.desc",
        {
          headers: {
            Range: `${start}-${start + PAGE_SIZE - 1}`,
            "Range-Unit": "items",
          },
        },
      );
      orders.push(...page);
      if (page.length < PAGE_SIZE) break;
    }

    return NextResponse.json({ orders });
  } catch (error) {
    console.error("Could not load staff orders.", error);
    return NextResponse.json({ error: "Could not load orders." }, { status: 502 });
  }
}
