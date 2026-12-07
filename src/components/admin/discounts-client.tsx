"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  createDiscountAction,
  updateDiscountAction,
} from "@/lib/actions/discounts";
import type { DiscountCode, DiscountType } from "@/lib/types";
import { formatRupiah, formatTanggal } from "@/lib/utils";

interface DiscountFormErrors {
  code?: string;
  value?: string;
  expiresAt?: string;
  server?: string;
}

interface AdminDiscountsClientProps {
  initialDiscounts: DiscountCode[];
}

function toDateInputValue(isoString: string): string {
  return isoString.slice(0, 10);
}

export function AdminDiscountsClient({
  initialDiscounts,
}: AdminDiscountsClientProps) {
  const router = useRouter();
  const [discounts, setDiscounts] =
    React.useState<DiscountCode[]>(initialDiscounts);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const [code, setCode] = React.useState("");
  const [type, setType] = React.useState<DiscountType>("persen");
  const [value, setValue] = React.useState("");
  const [expiresAt, setExpiresAt] = React.useState(
    `${new Date().getFullYear()}-12-31`
  );
  const [isActive, setIsActive] = React.useState(true);
  const [errors, setErrors] = React.useState<DiscountFormErrors>({});

  React.useEffect(() => {
    setDiscounts(initialDiscounts);
  }, [initialDiscounts]);

  function openCreateDialog() {
    setEditingId(null);
    setCode("");
    setType("persen");
    setValue("");
    setExpiresAt(`${new Date().getFullYear()}-12-31`);
    setIsActive(true);
    setErrors({});
    setDialogOpen(true);
  }

  function openEditDialog(item: DiscountCode) {
    setEditingId(item.id);
    setCode(item.code);
    setType(item.type);
    setValue(String(item.value));
    setExpiresAt(toDateInputValue(item.expiresAt));
    setIsActive(item.isActive);
    setErrors({});
    setDialogOpen(true);
  }

  function validate(): DiscountFormErrors {
    const nextErrors: DiscountFormErrors = {};
    const cleanCode = code.trim().toUpperCase();

    if (!/^[A-Z0-9]{3,20}$/.test(cleanCode)) {
      nextErrors.code =
        "Kode harus 3 sampai 20 karakter berupa huruf kapital dan angka.";
    }

    const parsedValue = Number(value);
    if (!Number.isInteger(parsedValue)) {
      nextErrors.value = "Nilai potongan harus berupa bilangan bulat.";
    } else if (type === "persen" && (parsedValue < 1 || parsedValue > 100)) {
      nextErrors.value = "Nilai diskon persen harus antara 1 sampai 100.";
    } else if (type === "nominal" && parsedValue < 1) {
      nextErrors.value = "Nilai diskon nominal minimal Rp1.";
    }

    if (!expiresAt) {
      nextErrors.expiresAt = "Tanggal kedaluwarsa wajib diisi.";
    }

    return nextErrors;
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const payload = {
      code: code.trim().toUpperCase(),
      type,
      value: Number(value),
      expiresAt,
      isActive,
    };

    setIsSaving(true);
    try {
      const result = editingId
        ? await updateDiscountAction(editingId, payload)
        : await createDiscountAction(payload);

      if (!result.ok || !result.discount) {
        const message = result.error ?? "Gagal menyimpan kode diskon.";
        if (message === "Kode diskon sudah digunakan") {
          setErrors({ code: message });
        } else {
          setErrors({ server: message });
        }
        return;
      }

      if (editingId) {
        setDiscounts((prev) =>
          prev.map((item) =>
            item.id === editingId ? result.discount! : item
          )
        );
        toast.success(`Kode diskon ${result.discount.code} berhasil diperbarui.`);
      } else {
        setDiscounts((prev) => [result.discount!, ...prev]);
        toast.success(
          `Kode diskon ${result.discount.code} berhasil ditambahkan.`
        );
      }

      setDialogOpen(false);
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold text-ink-primary sm:text-[32px]">
            Kode Diskon
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Buat dan kelola kode potongan harga persen atau nominal untuk halaman checkout.
          </p>
        </div>
        <Button type="button" onClick={openCreateDialog}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Kode Diskon
        </Button>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-5">
          {discounts.length === 0 ? (
            <div className="rounded-[8px] border border-border-default bg-surface-page p-10 text-center">
              <p className="text-base font-semibold text-ink-primary">
                Belum ada kode diskon
              </p>
              <p className="mt-1 text-sm text-ink-secondary">
                Tambahkan kode diskon pertama untuk memberikan potongan di halaman checkout.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kode</TableHead>
                      <TableHead>Jenis</TableHead>
                      <TableHead>Nilai Potongan</TableHead>
                      <TableHead>Kedaluwarsa</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {discounts.map((item) => {
                      const isExpired =
                        new Date(item.expiresAt).getTime() < Date.now();
                      return (
                        <TableRow key={item.id} className="hover:bg-surface-page">
                          <TableCell className="font-mono font-bold text-ink-primary">
                            {item.code}
                          </TableCell>
                          <TableCell className="capitalize">{item.type}</TableCell>
                          <TableCell className="font-semibold tabular-nums">
                            {item.type === "persen"
                              ? `${item.value}%`
                              : formatRupiah(item.value)}
                          </TableCell>
                          <TableCell className="text-ink-secondary">
                            {formatTanggal(item.expiresAt)}
                          </TableCell>
                          <TableCell>
                            {!item.isActive ? (
                              <Badge variant="neutral">Nonaktif</Badge>
                            ) : isExpired ? (
                              <Badge variant="warning">Kedaluwarsa</Badge>
                            ) : (
                              <Badge variant="success">Aktif</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => openEditDialog(item)}
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              Ubah
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              <div className="space-y-3 md:hidden">
                {discounts.map((item) => {
                  const isExpired =
                    new Date(item.expiresAt).getTime() < Date.now();
                  return (
                    <div
                      key={item.id}
                      className="rounded-[8px] border border-border-default p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-base font-bold text-ink-primary">
                            {item.code}
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-brand-700">
                            {item.type === "persen"
                              ? `Potongan ${item.value}%`
                              : `Potongan ${formatRupiah(item.value)}`}
                          </p>
                          <p className="text-xs text-ink-secondary">
                            Berlaku sampai {formatTanggal(item.expiresAt)}
                          </p>
                        </div>
                        {!item.isActive ? (
                          <Badge variant="neutral">Nonaktif</Badge>
                        ) : isExpired ? (
                          <Badge variant="warning">Kedaluwarsa</Badge>
                        ) : (
                          <Badge variant="success">Aktif</Badge>
                        )}
                      </div>
                      <div className="mt-3 flex justify-end border-t border-border-default pt-3">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEditDialog(item)}
                        >
                          Ubah
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Ubah Kode Diskon" : "Tambah Kode Diskon"}
            </DialogTitle>
            <DialogDescription>
              Setiap pesanan hanya dapat memakai satu kode diskon. Nilai diskon disalin ke pesanan saat dibuat.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} noValidate className="space-y-4">
            {errors.server && (
              <p
                role="alert"
                className="rounded-[8px] border border-red-200 bg-status-error-bg p-3 text-sm text-status-error"
              >
                {errors.server}
              </p>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="disc-code">Kode Diskon</Label>
              <Input
                id="disc-code"
                placeholder="Contoh: HEMAT10"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.toUpperCase());
                  setErrors((prev) => ({ ...prev, code: undefined }));
                }}
                aria-invalid={Boolean(errors.code)}
                aria-describedby={errors.code ? "err-disc-code" : undefined}
              />
              {errors.code && (
                <p id="err-disc-code" role="alert" className="text-sm text-status-error">
                  {errors.code}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="disc-type">Jenis Potongan</Label>
                <select
                  id="disc-type"
                  value={type}
                  onChange={(event) => {
                    setType(event.target.value as DiscountType);
                    setErrors((prev) => ({ ...prev, value: undefined }));
                  }}
                  className="flex h-11 w-full rounded-[8px] border border-border-default bg-surface-card px-3.5 text-base text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand-600"
                >
                  <option value="persen">Persen (%)</option>
                  <option value="nominal">Nominal (Rp)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="disc-value">
                  {type === "persen" ? "Nilai (%)" : "Nilai (Rupiah)"}
                </Label>
                <Input
                  id="disc-value"
                  type="number"
                  min={1}
                  max={type === "persen" ? 100 : undefined}
                  step={1}
                  placeholder={type === "persen" ? "10" : "20000"}
                  value={value}
                  onChange={(event) => {
                    setValue(event.target.value);
                    setErrors((prev) => ({ ...prev, value: undefined }));
                  }}
                  aria-invalid={Boolean(errors.value)}
                  aria-describedby={errors.value ? "err-disc-value" : undefined}
                />
                {errors.value && (
                  <p id="err-disc-value" role="alert" className="text-sm text-status-error">
                    {errors.value}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="disc-expiry">Tanggal Kedaluwarsa</Label>
              <Input
                id="disc-expiry"
                type="date"
                value={expiresAt}
                onChange={(event) => {
                  setExpiresAt(event.target.value);
                  setErrors((prev) => ({ ...prev, expiresAt: undefined }));
                }}
                aria-invalid={Boolean(errors.expiresAt)}
                aria-describedby={errors.expiresAt ? "err-disc-exp" : undefined}
              />
              {errors.expiresAt && (
                <p id="err-disc-exp" role="alert" className="text-sm text-status-error">
                  {errors.expiresAt}
                </p>
              )}
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-[8px] border border-border-default p-3">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
                className="h-4 w-4 accent-brand-700"
              />
              <span className="text-sm font-medium text-ink-primary">
                Kode diskon aktif
              </span>
            </label>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={() => setDialogOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Menyimpan...
                  </>
                ) : (
                  "Simpan Kode Diskon"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
