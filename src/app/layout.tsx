import type { Metadata } from "next";
import "./globals.scss";

export const metadata: Metadata = {
  title: "Meridian Market — Good things, better days",
  description:
    "Considered finds for your everyday, with a helpful AI shopping assistant.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
