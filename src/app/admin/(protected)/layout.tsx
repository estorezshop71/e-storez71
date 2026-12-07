import { AdminShell } from "@/components/admin-shell";
import { requireAdminSession } from "@/lib/admin-guard";

export default async function ProtectedAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const admin = await requireAdminSession();
  return <AdminShell adminEmail={admin.email}>{children}</AdminShell>;
}
