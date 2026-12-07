import { StoreHeader } from "@/components/store-header";

export default function StoreLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col bg-surface-page">
      <StoreHeader />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border-default bg-surface-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-ink-secondary sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="font-semibold text-ink-primary">E-Storez71</p>
          <p>Hak cipta 2026 E-Storez71. Seluruh hak dilindungi.</p>
        </div>
      </footer>
    </div>
  );
}
