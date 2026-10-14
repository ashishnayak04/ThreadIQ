import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { Providers } from "@/providers";
import { PwaRegister } from "@/components/shared/pwa-register";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans-body",
  subsets: ["latin"],
  display: "swap",
  weight: ["300", "400", "500", "600", "700", "800"],
});

const playfair = Playfair_Display({
  variable: "--font-display-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

export const viewport: Viewport = {
  themeColor: "#5C6B52",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: {
    default: "ThreadIQ — AI Personal Fashion Intelligence",
    template: "%s · ThreadIQ",
  },
  description:
    "ThreadIQ is an AI-powered personal fashion intelligence platform that learns your taste, occasions, and budget to deliver curated styling and outfit confidence.",
  keywords: [
    "fashion intelligence",
    "AI stylist",
    "personal styling",
    "outfit recommendations",
    "capsule wardrobe",
    "color analysis",
  ],
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ThreadIQ",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-icon.png",
  },
  metadataBase: new URL("http://localhost:3000"),
  openGraph: {
    title: "ThreadIQ — AI Personal Fashion Intelligence",
    description:
      "A luxury fashion intelligence platform. Converse naturally with your AI stylist, discover curated looks, and elevate your personal style.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable} h-full antialiased`}>
      <body className="min-h-dvh bg-background text-foreground selection:bg-[#141312] selection:text-[#FAF8F5] font-sans">
        <Providers>
          {children}
          <PwaRegister />
        </Providers>
      </body>
    </html>
  );
}
