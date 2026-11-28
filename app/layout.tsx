import type { Metadata } from "next";
import NavigationLoading from "./navigation-loading";
import { Anton, Barlow_Condensed, DM_Sans } from "next/font/google";

const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-dm" });
const barlow = Barlow_Condensed({ subsets: ["latin"], weight: ["700", "800", "900"], display: "swap", variable: "--font-barlow" });
const anton = Anton({ subsets: ["latin"], weight: "400", display: "swap", variable: "--font-anton", preload: false });
import "./globals.css";
import "./reference.css";
import "./technova-home.css";
import "./participant-portal.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://technovaukfcet.in";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "TECHNOVA 2K26 | UKFCET",
  description: "TECHNOVA 2K26 at UKFCET — a student tech fest featuring Quiz, Ideathon and Hackathon.",
  robots: { index: true, follow: true },
  openGraph: { title: "TECHNOVA 2K26 | UKFCET", description: "A student innovation competition at UKF College of Engineering and Technology, featuring quiz, ideathon and hackathon rounds.", url: siteUrl, siteName: "TECHNOVA 2K26", type: "website" },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-48.png", type: "image/png", sizes: "48x48" },
      { url: "/favicon-192.png", type: "image/png", sizes: "192x192" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${dmSans.variable} ${barlow.variable} ${anton.variable}`}>
      <body className="antialiased"><NavigationLoading />{children}</body>
    </html>
  );
}
