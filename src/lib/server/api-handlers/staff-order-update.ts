import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffEmail } from "@/lib/server/staff-auth";
import { isSupabaseConfigured, supabaseRequest } from "@/lib/server/supabase";
import { readJsonBody } from "@/lib/server/http";

const OrderUpdate = z.object({
  status: z.string().trim().min(1).max(40),
  trackingNumber: z.string().trim().max(100),
  estimatedDelivery: z.union([z.iso.date(), z.literal("")]),
});

type UpdatedOrder = {
  order_number: string;
  status: string;
  tracking_number: string | null;
  estimated_delivery: string | null;
};

export async function PATCH(
  request: Request,
  context: { params: Promise<{ orderNumber: string }> },
) {
  try {
    const staffEmail = await getStaffEmail();
    if (!staffEmail) {
      return NextResponse.json({ error: "Staff sign-in is required." }, { status: 401 });
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
    }

    const { orderNumber } = await context.params;
    if (!/^[a-zA-Z0-9-]{1,50}$/.test(orderNumber)) {
      return NextResponse.json({ error: "Order was not found." }, { status: 404 });
    }

    const jsonResult = await readJsonBody(request);
    if (!jsonResult.ok) return jsonResult.response;
    const body = jsonResult.body;

    const parsedBody = OrderUpdate.safeParse(body);
    if (!parsedBody.success) {
      return NextResponse.json(
        { error: "Provide a valid status, tracking number, and estimated delivery date." },
        { status: 400 },
      );
    }

    const { status, trackingNumber, estimatedDelivery } = parsedBody.data;
    const updatedOrders = await supabaseRequest<UpdatedOrder[]>(
      `orders?order_number=eq.${encodeURIComponent(orderNumber)}&select=order_number,status,tracking_number,estimated_delivery`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          status,
          tracking_number: trackingNumber || null,
          estimated_delivery: estimatedDelivery || null,
        }),
      },
    );
    const order = updatedOrders[0];
    if (!order) {
      return NextResponse.json({ error: "Order was not found." }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (error) {
    console.error("Could not update staff order.", error);
    return NextResponse.json(
      { error: "Could not update the order. Refresh and try again." },
      { status: 502 },
    );
  }
}
