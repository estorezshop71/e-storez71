import Link from "next/link";
import { redirect } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { AdminLoginForm } from "@/components/admin-login-form";
import { getAdminSession } from "@/lib/admin-guard";

export default async function AdminLoginPage() {
  const admin = await getAdminSession();
  if (admin) {
    redirect("/admin");
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-page">
      <header className="border-b border-border-default bg-surface-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-[8px] py-1 text-lg font-bold tracking-tight text-ink-primary"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-brand-600 text-white">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              E-<span className="text-brand-600">Storez71</span>
            </span>
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <AdminLoginForm />
      </main>
      <footer className="border-t border-border-default bg-surface-card">
        <div className="mx-auto max-w-6xl px-4 py-5 text-center text-sm text-ink-secondary sm:px-6">
          E-Storez71. Area Administrasi Toko.
        </div>
      </footer>
    </div>
  );
}
