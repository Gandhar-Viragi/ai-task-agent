import type { Metadata } from "next";
import { Inter } from "next/font/google"; // Swapped Geist for Inter
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "AI Task Agent",
  description: "Productivity automation powered by Groq",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body 
        className={`${inter.className} min-h-full flex flex-col bg-[#f9f9f9] text-[#0d0d0d]`}
      >
        {children}
      </body>
    </html>
  );
}