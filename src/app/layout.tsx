import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "NexHub - Modern Operations Platform",
  description: "Next Generation IT Management Platform for asset tracking, tickets, and equipment checkout",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "NexHub",
  },
  applicationName: "NexHub",
  keywords: ["IT", "operations", "asset management", "tickets", "maintenance"],
  authors: [{ name: "NexHub Team" }],
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
};

import { Providers } from "@/components/Providers";
import MaintenanceCheck from "@/components/MaintenanceCheck";
import ChatSystem from "@/components/ChatSystem";
import PWARegister from "@/components/PWARegister";
import CommandPalette from "@/components/CommandPalette";
import { ToastProvider } from "@/components/providers/toast-provider";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      </head>
      <body className={inter.className} suppressHydrationWarning>
        <Providers>
          <ToastProvider />
          <PWARegister />
          <CommandPalette />
          <MaintenanceCheck>{children}</MaintenanceCheck>
          <ChatSystem />
        </Providers>
      </body>
    </html>
  );
}

