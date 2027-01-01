import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Libre_Caslon_Text } from "next/font/google";
import "./globals.css";

// Brand type (docs/BRAND.md §5): a traditional serif for the name and headings, a clean sans for the interface.
const serif = Libre_Caslon_Text({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-serif" });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
// Monospace for scores, data and small labels on the marketing site (BRAND.md §5 "Website feel").
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: { default: "The Annual: your golf trip, organized", template: "%s · The Annual" },
  description: "Plan the trip, set the teams and follow the scores, all in one place. For friend groups who take a golf trip every year.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Font variables go on <html>: globals.css builds --font-heading/--font-body from them on :root,
    // so they must exist there (on <body> they'd be undefined at :root and fall back to the browser default).
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        {children}
      </body>
    </html>
  );
}
