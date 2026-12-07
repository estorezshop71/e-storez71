import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { CartProvider } from "@/components/cart-provider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Katalog Produk | E-Storez71",
  description:
    "Belanja produk pilihan dengan pembayaran QRIS atau Transfer Bank BCA dan ongkir otomatis di E-Storez71.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="min-h-screen bg-surface-page text-ink-primary font-sans antialiased">
        <CartProvider>
          {children}
          <Toaster position="top-right" richColors={false} />
        </CartProvider>
      </body>
    </html>
  );
}
