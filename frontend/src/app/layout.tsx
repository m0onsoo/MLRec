import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MLRec",
  description: "Movie recommendations powered by LightGCN.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
