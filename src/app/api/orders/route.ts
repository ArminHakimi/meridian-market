import { NextResponse } from "next/server";
import { getCustomerIdentity } from "@/lib/server/customer-auth";
import { readJsonBody } from "@/lib/server/http";
import { normalizeEmail } from "@/lib/server/validation";
import { isSupabaseConfigured, supabaseRequest } from "@/lib/server/supabase";

type RequestedItem = {
  productId: string;
  quantity: number;
};

type CreateOrderInput = {
  confirmed: boolean;
  customerName: string;
  email: string;
  shippingAddress: string;
  items: RequestedItem[];
};

function isOrderInput(value: unknown): value is CreateOrderInput {
  if (!value || typeof value !== "object") return false;
  const input = value as Record<string, unknown>;
  return (
    input.confirmed === true &&
    typeof input.customerName === "string" &&
    input.customerName.trim().length >= 2 &&
    input.customerName.trim().length <= 100 &&
    typeof input.email === "string" &&
    input.email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email) &&
    typeof input.shippingAddress === "string" &&
    input.shippingAddress.trim().length >= 8 &&
    input.shippingAddress.trim().length <= 500 &&
    Array.isArray(input.items) &&
    input.items.length > 0 &&
    input.items.length <= 20 &&
    input.items.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        typeof item.productId === "string" &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0 &&
        item.quantity <= 10,
    )
  );
}

export async function POST(request: Request) {
  const parsedBody = await readJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;
  const input = parsedBody.body;

  if (!isOrderInput(input)) {
    return NextResponse.json(
      { error: "Confirm the order and provide valid contact, shipping, and item details." },
      { status: 400 },
    );
  }

  try {
    if (isSupabaseConfigured()) {
      const normalizedEmail = normalizeEmail(input.email);
      const signedInCustomer = await getCustomerIdentity();
      const customer =
        signedInCustomer?.email === normalizedEmail ? signedInCustomer : null;

      const orderFunction = customer
        ? "rpc/create_store_order_for_customer"
        : "rpc/create_store_order";
      const orderArguments = {
        ...(customer ? { p_customer_id: customer.id } : {}),
        p_customer_name: input.customerName.trim(),
        p_customer_email: normalizedEmail,
        p_shipping_address: input.shippingAddress.trim(),
        p_items: input.items.map((item) => ({
          product_id: item.productId,
          quantity: item.quantity,
        })),
      };
      const [order] = await supabaseRequest<
        {
          order_number: string;
          subtotal: number;
          shipping_fee: number;
          total: number;
          status: string;
        }[]
      >(orderFunction, {
        method: "POST",
        body: JSON.stringify(orderArguments),
      });

      if (!order) throw new Error("Order creation returned no order.");
      return NextResponse.json({
        orderNumber: order.order_number,
        subtotal: Number(order.subtotal),
        total: Number(order.total),
        status: order.status,
        source: "supabase",
      });
    }

    return NextResponse.json(
      { error: "Supabase is not configured. Orders cannot be placed without the database." },
      { status: 500 },
    );
  } catch (error) {
    console.error("Order creation failed.", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not place the order." },
      { status: 400 },
    );
  }
}
