import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { fetchActiveProducts } from "@/lib/server/products";
import { isSupabaseConfigured } from "@/lib/server/supabase";

export async function GET() {
  await cookies();
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Supabase is not configured. Product data is unavailable." },
        { status: 500 },
      );
    }

    const products = await fetchActiveProducts();

    return NextResponse.json({ products, source: "supabase" });
  } catch (error) {
    console.error("Could not load products from Supabase.", error);
    return NextResponse.json(
      { error: "Could not load the product catalog." },
      { status: 502 },
    );
  }
}
