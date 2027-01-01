import type { Metadata } from "next";
import { Inter, Libre_Caslon_Text } from "next/font/google";
import { ConfirmProvider } from "./confirm-dialog";
import "./globals.css";

// Brand type (docs/BRAND.md §5): a traditional serif for the name and headings, a clean sans for the interface.
const serif = Libre_Caslon_Text({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-serif" });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "The Annual",
  description: "Plan your golf trip, manage your group and follow the scores.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${serif.variable} ${sans.variable}`}>
        <ConfirmProvider>{children}</ConfirmProvider>
      </body>
    </html>
  );
}
