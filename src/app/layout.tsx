import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Bachat Boss — Small wins. Real progress.",
  description: "Turn money discoveries into tiny, achievable saving quests.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
