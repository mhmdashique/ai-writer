import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "AI Writer — Write, research and create professional documents",
    template: "%s · AI Writer",
  },
  description:
    "AI-powered writing workspace: grammar and rewriting, document generation, research with real citations, file tools, and clean DOCX and PDF export.",
  openGraph: {
    title: "AI Writer — Write, research and create professional documents in one workspace",
    description:
      "Fix, rewrite and translate text. Generate letters, reports and manuscripts. Research with real sources. Edit files with AI and export DOCX and PDF.",
    type: "website",
    siteName: "AI Writer",
  },
  twitter: {
    card: "summary",
    title: "AI Writer",
    description: "Write, research and create professional documents in one workspace.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
