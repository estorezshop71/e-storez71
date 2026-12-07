import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard Admin | E-Storez71",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
