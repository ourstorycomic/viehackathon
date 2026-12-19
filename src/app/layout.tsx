import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : "http://localhost:3000"),
  ),
  title: {
    default: "VieHackathon | Chemistry workbook",
    template: "%s | VieHackathon",
  },
  description:
    "Six chemistry lessons, a virtual laboratory, and a notebook for your observations. Study reactions in English or Vietnamese.",
  applicationName: "VieHackathon",
  twitter: { card: "summary_large_image" },
  openGraph: {
    title: "VieHackathon | Chemistry workbook",
    description:
      "Work through a reaction. Record a prediction. Compare it with what happens.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
