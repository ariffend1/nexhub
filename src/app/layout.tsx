import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "NexHub - Modern Operations Platform",
  description: "Next Generation IT Management Platform",
};

import { Providers } from "@/components/Providers";
import MaintenanceCheck from "@/components/MaintenanceCheck";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>
          <MaintenanceCheck>{children}</MaintenanceCheck>
        </Providers>
      </body>
    </html>
  );
}
