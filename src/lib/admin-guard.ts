import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { user } from "@/db/schema";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: "admin";
}

export async function getAdminSession(): Promise<AdminUser | null> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.id) {
    return null;
  }

  // Verifikasi peran langsung dari tabel user di server agar tidak bergantung pada cache atau input browser.
  const [dbUser] = await db
    .select({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1);

  if (!dbUser || dbUser.role !== "admin") {
    return null;
  }

  return dbUser;
}

export async function requireAdminSession(): Promise<AdminUser> {
  const admin = await getAdminSession();
  if (!admin) {
    redirect("/admin/login");
  }
  return admin;
}

export async function assertAdminAction(): Promise<AdminUser> {
  const admin = await getAdminSession();
  if (!admin) {
    throw new Error("Akses ditolak. Silakan masuk sebagai admin terlebih dahulu.");
  }
  return admin;
}
