import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import { Providers } from "@/providers";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans-body",
  subsets: ["latin"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-display-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ThreadIQ — Your AI Fashion Stylist",
    template: "%s · ThreadIQ",
  },
  description:
    "ThreadIQ is an AI-powered personal fashion stylist that understands your style, occasions, and budget — and helps you dress with confidence every day.",
  keywords: [
    "fashion",
    "AI stylist",
    "personal stylist",
    "outfit recommendations",
    "style profile",
  ],
  metadataBase: new URL("http://localhost:3000"),
  openGraph: {
    title: "ThreadIQ — Your AI Fashion Stylist",
    description:
      "A personal fashion intelligence platform. Chat naturally, get styled instantly, dress with confidence.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="min-h-dvh bg-background text-foreground">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
