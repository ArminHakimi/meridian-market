import Image from "next/image";
import type { Product } from "@/lib/store";

const photos: Readonly<Record<string, string>> = {
  "cloud-nine-headphones": "/products/cloud-nine-headphones.jpg",
  "weekend-canvas-tote": "/products/weekend-canvas-tote.jpg",
  "slow-morning-mug": "/products/slow-morning-mug.jpg",
  "everywhere-water-bottle": "/products/everywhere-water-bottle.jpg",
  "soft-landing-throw": "/products/soft-landing-throw.jpg",
  "trail-day-pack": "/products/trail-day-pack.jpg",
};

export function ProductPhoto({
  product,
  className,
  sizes,
}: {
  product: Pick<Product, "id" | "emoji">;
  className: string;
  sizes: string;
}) {
  const src = photos[product.id];

  if (!src) {
    return <span className={className} aria-hidden="true">{product.emoji}</span>;
  }

  const contain = product.id === "everywhere-water-bottle";

  return (
    <Image
      src={src}
      alt=""
      fill
      sizes={sizes}
      className={className}
      style={contain ? { objectFit: "contain", backgroundColor: "#f8f7f4" } : undefined}
      aria-hidden="true"
    />
  );
}
