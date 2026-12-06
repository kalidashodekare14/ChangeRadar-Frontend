import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "@/styles/globals.css";
import { Providers } from "./providers";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "ChangeRadar",
    template: "%s | ChangeRadar",
  },
  description:
    "ChangeRadar helps teams compare document versions, see deterministic evidence for every change, and review AI-assisted impact insights before approval.",
  applicationName: "ChangeRadar",
  keywords: ["document comparison", "document diff", "change review", "AI document analysis", "version comparison"],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "ChangeRadar",
    title: "ChangeRadar — Document change intelligence",
    description:
      "Compare document versions, inspect deterministic diffs, and review AI-assisted impact insights with evidence.",
    images: [
      {
        url: "/og-image.svg",
        width: 1200,
        height: 630,
        alt: "ChangeRadar — Document change intelligence",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ChangeRadar — Document change intelligence",
    description:
      "Compare document versions, inspect deterministic diffs, and review AI-assisted impact insights with evidence.",
    images: ["/og-image.svg"],
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: ["/icon.svg"],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1220" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body className="font-sans antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
