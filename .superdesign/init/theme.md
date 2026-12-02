# ThreadIQ theme
## Compact tokens
Chalk #faf8f5; ink #141312; sand #f2ece1; border #e5e0d8; secondary text #6b665f; destructive #9e2a1b.
Display: Playfair Display. Body: Inter. Existing brand: black TQ block plus uppercase ThreadIQ wordmark.
Hairline borders, sharp cards, restrained typography, warm neutrals; no gradients or glows.
Tailwind defaults: sm640 md768 lg1024 xl1280; spacing on 4px scale. Sidebar lg:w-64, main lg:pl-64.
Camera video preserves native aspect ratio. Real model output is a photo; live preview is a 2D overlay.

## Raw sources
## frontend/src/app/globals.css

```css
@import "tailwindcss";
@import "../styles/tw-animate.css";

/* ---------------------------------------------------------------------------
   ThreadIQ Design Tokens — "Atelier Minimalist / Obsidian & Chalk"
   Warm archival chalk foundation, deep obsidian ink, razor-sharp 1px hairlines.
   Zero gradients. Zero glow effects. High-editorial tension.
--------------------------------------------------------------------------- */

:root {
  --background: #faf8f5;
  --foreground: #141312;

  --card: #ffffff;
  --card-foreground: #141312;

  --popover: #faf8f5;
  --popover-foreground: #141312;

  --primary: #141312;
  --primary-foreground: #faf8f5;

  --secondary: #f2ece1;
  --secondary-foreground: #141312;

  --muted: #f1ebdF;
  --muted-foreground: #6b665f;

  --accent: #ebe5d8;
  --accent-foreground: #141312;

  --destructive: #9e2a1b;
  --destructive-foreground: #faf8f5;

  --border: #e5e0d8;
  --input: #e5e0d8;
  --ring: #141312;

  /* Architectural Hairlines & Charcoal Ink */
  --ink-950: #0a0a09;
  --ink-900: #141312;
  --ink-800: #262422;
  --ink-700: #3d3a36;
  --ink-600: #524f4a;
  --ink-500: #6b665f;
  --ink-400: #8c867d;
  --ink-300: #b0aaa0;
  --ink-200: #d4cec5;
  --ink-100: #e5e0d8;
  --ink-50: #faf8f5;

  /* Sharp architectural corners */
  --radius-sm: 0px;
  --radius-md: 0px;
  --radius-lg: 0px;
  --radius-xl: 0px;
  --radius-2xl: 0px;
  --radius-3xl: 0px;
  --radius-full: 9999px;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);

  --color-ink-950: var(--ink-950);
  --color-ink-900: var(--ink-900);
  --color-ink-800: var(--ink-800);
  --color-ink-700: var(--ink-700);
  --color-ink-600: var(--ink-600);
  --color-ink-500: var(--ink-500);
  --color-ink-400: var(--ink-400);
  --color-ink-300: var(--ink-300);
  --color-ink-200: var(--ink-200);
  --color-ink-100: var(--ink-100);
  --color-ink-50: var(--ink-50);

  --font-sans: var(--font-sans-body);
  --font-display: var(--font-display-serif);

  --radius-sm: var(--radius-sm);
  --radius-md: var(--radius-md);
  --radius-lg: var(--radius-lg);
  --radius-xl: var(--radius-xl);
  --radius-2xl: var(--radius-2xl);
  --radius-3xl: var(--radius-3xl);
  --radius-full: var(--radius-full);
}

@layer base {
  * {
    border-color: var(--border);
  }

  html {
    scroll-behavior: smooth;
    background-color: var(--background);
  }

  body {
    background-color: var(--background);
    color: var(--foreground);
    font-family: var(--font-sans-body), ui-sans-serif, system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }

  ::selection {
    background-color: #141312;
    color: #faf8f5;
  }

  :focus-visible {
    outline: 1px solid #141312;
    outline-offset: 2px;
  }

  /* Refined quiet scrollbars */
  * {
    scrollbar-width: thin;
    scrollbar-color: #d4cec5 transparent;
  }
}

@layer utilities {
  .font-display {
    font-family: var(--font-display-serif), "Bodoni Moda", "Playfair Display", Georgia, serif;
  }

  .text-balance {
    text-wrap: balance;
  }

  .text-pretty {
    text-wrap: pretty;
  }

  .no-scrollbar {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
  .no-scrollbar::-webkit-scrollbar {
    display: none;
  }

  .label-caps {
    font-size: 10px;
    font-weight: 600;
    line-height: 12px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
  }

  .hairline-border {
    border: 1px solid var(--border);
  }

  .hairline-b {
    border-bottom: 1px solid var(--border);
  }

  .hairline-t {
    border-top: 1px solid var(--border);
  }

  .hairline-r {
    border-right: 1px solid var(--border);
  }

  .hairline-l {
    border-left: 1px solid var(--border);
  }
}


```

## frontend/src/app/layout.tsx

```tsx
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

```

## frontend/src/providers.tsx

```tsx
"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            refetchOnWindowFocus: false,
            staleTime: 30_000,
          },
          mutations: {
            retry: 0,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "var(--card)",
            color: "var(--card-foreground)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-lg)",
            boxShadow: "var(--shadow-lift)",
            fontSize: "0.9rem",
          },
        }}
      />
    </QueryClientProvider>
  );
}

```