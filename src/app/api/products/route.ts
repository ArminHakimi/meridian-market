import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { Product } from "@/lib/store";
import { isSupabaseConfigured, supabaseRequest } from "@/lib/server/supabase";

type DatabaseProduct = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  compare_at_price: number | null;
  emoji: string;
  accent: string;
  stock: number;
  featured: boolean;
};

export async function GET() {
  await cookies();
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Supabase is not configured. Product data is unavailable." },
        { status: 500 },
      );
    }

    const rows = await supabaseRequest<DatabaseProduct[]>(
      "products?select=id,name,category,description,price,compare_at_price,emoji,accent,stock,featured&is_active=eq.true&order=featured.desc,name.asc",
    );
    const products: Product[] = rows.map((row) => ({
      id: row.id,
      name: row.name,
      category: row.category,
      description: row.description,
      price: Number(row.price),
      compareAtPrice: row.compare_at_price
        ? Number(row.compare_at_price)
        : undefined,
      emoji: row.emoji,
      accent: row.accent,
      stock: row.stock,
      featured: row.featured,
    }));

    return NextResponse.json({ products, source: "supabase" });
  } catch (error) {
    console.error("Could not load products from Supabase.", error);
    return NextResponse.json(
      { error: "Could not load the product catalog." },
      { status: 502 },
    );
  }
}
