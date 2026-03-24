import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "VinuWilsonT Tools",
  description:
    "Tablet Weaning Calculator & Stock Probability Analyzer",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 min-h-screen">
        <nav className="bg-white border-b border-gray-200 px-4 py-3">
          <div className="max-w-7xl mx-auto flex gap-6 text-sm font-medium">
            <Link href="/" className="text-gray-600 hover:text-blue-600 transition">
              Weaning Calculator
            </Link>
            <Link href="/stocks" className="text-gray-600 hover:text-blue-600 transition">
              Stock Probability Analyzer
            </Link>
          </div>
        </nav>
        {children}
      </body>
    </html>
  );
}
