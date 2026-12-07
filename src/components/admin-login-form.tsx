"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage("Masukkan alamat email admin yang valid.");
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Kata sandi minimal 8 karakter.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await authClient.signIn.email({
        email: trimmedEmail,
        password,
      });

      if (response.error) {
        setErrorMessage("Email atau kata sandi admin tidak valid.");
        return;
      }

      toast.success("Berhasil masuk ke dashboard admin.");
      router.push("/admin");
      router.refresh();
    } catch {
      setErrorMessage("Gagal terhubung ke server autentikasi. Coba lagi.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="space-y-1.5">
        <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-[8px] bg-brand-50 text-brand-600">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <CardTitle className="text-2xl font-bold">Masuk Admin</CardTitle>
        <CardDescription>
          Masukkan email dan kata sandi admin untuk mengelola produk, pesanan, dan kode diskon E-Storez71.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="admin-email">Email Admin</Label>
            <Input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="admin@contoh.id"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setErrorMessage("");
              }}
              aria-invalid={Boolean(errorMessage)}
              aria-describedby={errorMessage ? "login-error" : undefined}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-password">Kata Sandi</Label>
            <Input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setErrorMessage("");
              }}
              aria-invalid={Boolean(errorMessage)}
              aria-describedby={errorMessage ? "login-error" : undefined}
            />
          </div>

          {errorMessage && (
            <div
              id="login-error"
              role="alert"
              className="flex items-start gap-2 rounded-[8px] border border-red-200 bg-status-error-bg p-3 text-sm text-status-error"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <Button type="submit" size="lg" disabled={isLoading} className="w-full">
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Memeriksa...
              </>
            ) : (
              "Masuk ke Dashboard"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
