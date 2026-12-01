import type { Metadata, Viewport } from "next";
import { Jost, Vazirmatn } from "next/font/google";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const vazirmatn = Vazirmatn({
  variable: "--font-vazirmatn",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
  weight: ["400"],
});

export const metadata: Metadata = {
  title: "Aster",
  description: "قدم‌های کوچک، ستاره‌های درخشان",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Aster",
  },
  icons: {
    icon: [{ url: "/aster/mark.png", type: "image/png" }],
    apple: [{ url: "/aster/mark.png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} ${jost.variable} h-full`}>
      <body className="h-dvh w-full overflow-hidden antialiased">{children}</body>
    </html>
  );
}