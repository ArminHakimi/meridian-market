import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCustomerIdentity } from "@/lib/server/customer-auth";
import { isSupabaseConfigured, supabaseRequest } from "@/lib/server/supabase";

type CustomerOrder = {
  order_number: string;
  status: string;
  tracking_number: string | null;
  estimated_delivery: string | null;
  subtotal: number;
  shipping_fee: number;
  created_at: string;
  order_items: { product_name: string; quantity: number }[];
};

export async function GET() {
  await cookies();
  try {
    const customer = await getCustomerIdentity();
    if (!customer) {
      return NextResponse.json({ error: "Sign in to view your orders." }, { status: 401 });
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
    }

    await supabaseRequest<number>("rpc/claim_customer_orders", {
      method: "POST",
      body: JSON.stringify({
        p_customer_id: customer.id,
        p_customer_email: customer.email,
      }),
    });

    const orders = await supabaseRequest<CustomerOrder[]>(
      `orders?select=order_number,status,tracking_number,estimated_delivery,subtotal,shipping_fee,created_at,order_items(product_name,quantity)&customer_id=eq.${customer.id}&order=created_at.desc&limit=100`,
    );
    return NextResponse.json({ orders });
  } catch (error) {
    console.error("Could not load customer orders.", error);
    return NextResponse.json(
      { error: "Could not load your orders. Please try again later." },
      { status: 502 },
    );
  }
}
