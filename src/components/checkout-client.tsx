"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  QrCode,
  ShoppingCart,
  Tag,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCart } from "@/components/cart-provider";
import { validateDiscountCodeAction } from "@/lib/actions/discounts";
import { createOrderAction } from "@/lib/actions/orders";
import {
  DIRECT_TRANSFER_BANK,
  QRIS_STATIC_INFO,
  STORE_WHATSAPP,
} from "@/lib/payment";
import {
  getCourierLabel,
  type CityOption,
  type PaymentMethod,
  type ShippingServiceOption,
} from "@/lib/types";
import { cn, formatBerat, formatRupiah } from "@/lib/utils";

interface CheckoutErrors {
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  shippingAddress?: string;
  city?: string;
  courierService?: string;
}

interface CheckoutClientProps {
  allowedCouriers: string[];
}

export function CheckoutClient({ allowedCouriers }: CheckoutClientProps) {
  const router = useRouter();
  const {
    storageItems,
    resolvedItems,
    subtotal,
    totalWeightGram,
    isHydrated,
    isSyncing,
    refreshCartFromServer,
    clearCart,
  } = useCart();

  const [customerName, setCustomerName] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [shippingAddress, setShippingAddress] = React.useState("");

  const [cityQuery, setCityQuery] = React.useState("");
  const [cityOptions, setCityOptions] = React.useState<CityOption[]>([]);
  const [citySearchError, setCitySearchError] = React.useState<string | null>(null);
  const [isSearchingCities, setIsSearchingCities] = React.useState(false);
  const [selectedCity, setSelectedCity] = React.useState<CityOption | null>(null);
  const [showCityDropdown, setShowCityDropdown] = React.useState(false);

  const [selectedCourier, setSelectedCourier] = React.useState<string>(
    allowedCouriers[0] ?? "jne"
  );
  const [shippingServices, setShippingServices] = React.useState<
    ShippingServiceOption[]
  >([]);
  const [selectedServiceCode, setSelectedServiceCode] = React.useState<string>("");
  const [isLoadingShipping, setIsLoadingShipping] = React.useState(false);
  const [shippingError, setShippingError] = React.useState<string | null>(null);

  const [discountInput, setDiscountInput] = React.useState("");
  const [isCheckingDiscount, setIsCheckingDiscount] = React.useState(false);
  const [appliedDiscount, setAppliedDiscount] = React.useState<{
    code: string;
    type: "persen" | "nominal";
    value: number;
    amount: number;
  } | null>(null);
  const [discountMessage, setDiscountMessage] = React.useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const [paymentMethod, setPaymentMethod] =
    React.useState<PaymentMethod>("transfer_bank");

  const [errors, setErrors] = React.useState<CheckoutErrors>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    void refreshCartFromServer();
  }, [refreshCartFromServer]);

  // Pencarian kota RajaOngkir lewat route handler server dengan debounce.
  React.useEffect(() => {
    if (!showCityDropdown) return;
    const trimmed = cityQuery.trim();
    if (trimmed.length < 2) {
      setCityOptions([]);
      setCitySearchError(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearchingCities(true);
      setCitySearchError(null);
      try {
        const res = await fetch(
          `/api/shipping/cities?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal, cache: "no-store" }
        );
        const data = (await res.json()) as {
          cities?: CityOption[];
          error?: string;
        };
        if (!res.ok) {
          setCityOptions([]);
          setCitySearchError(
            data.error ?? "Ongkos kirim belum tersedia. Coba lagi beberapa saat."
          );
          return;
        }
        setCityOptions(data.cities ?? []);
      } catch (err: unknown) {
        if ((err as Error).name !== "AbortError") {
          setCitySearchError("Ongkos kirim belum tersedia. Coba lagi beberapa saat.");
        }
      } finally {
        setIsSearchingCities(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [cityQuery, showCityDropdown]);

  // Hitung ongkos kirim di server saat kota tujuan, kurir, atau total berat berubah.
  React.useEffect(() => {
    if (!selectedCity || totalWeightGram <= 0) {
      setShippingServices([]);
      setSelectedServiceCode("");
      setShippingError(null);
      return;
    }

    const controller = new AbortController();
    async function fetchShippingCost() {
      setIsLoadingShipping(true);
      setShippingError(null);
      try {
        const res = await fetch("/api/shipping/cost", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            destinationCityId: selectedCity!.id,
            weightGram: totalWeightGram,
            courier: selectedCourier,
          }),
          signal: controller.signal,
          cache: "no-store",
        });

        const data = (await res.json()) as {
          services?: ShippingServiceOption[];
          error?: string;
        };

        if (!res.ok || !data.services || data.services.length === 0) {
          setShippingServices([]);
          setSelectedServiceCode("");
          setShippingError(
            data.error ?? "Ongkos kirim belum tersedia. Coba lagi beberapa saat."
          );
          return;
        }

        setShippingServices(data.services);
        setSelectedServiceCode(data.services[0].service);
      } catch (err: unknown) {
        if ((err as Error).name !== "AbortError") {
          setShippingServices([]);
          setSelectedServiceCode("");
          setShippingError("Ongkos kirim belum tersedia. Coba lagi beberapa saat.");
        }
      } finally {
        setIsLoadingShipping(false);
      }
    }

    void fetchShippingCost();
    return () => controller.abort();
  }, [selectedCity, selectedCourier, totalWeightGram]);

  const activeService = shippingServices.find(
    (service) => service.service === selectedServiceCode
  );
  const shippingCost = activeService ? activeService.cost : 0;

  // Hitung ulang nominal diskon jika subtotal berubah.
  const discountAmount = appliedDiscount
    ? appliedDiscount.type === "persen"
      ? Math.min(subtotal, Math.floor((subtotal * appliedDiscount.value) / 100))
      : Math.min(subtotal, appliedDiscount.value)
    : 0;

  const grandTotal = Math.max(0, subtotal - discountAmount + shippingCost);

  function handleSelectCity(city: CityOption) {
    setSelectedCity(city);
    setCityQuery(city.label);
    setShowCityDropdown(false);
    setErrors((prev) => ({ ...prev, city: undefined }));
  }

  async function handleApplyDiscount() {
    setIsCheckingDiscount(true);
    setDiscountMessage(null);
    try {
      const result = await validateDiscountCodeAction(discountInput, subtotal);
      if (!result.ok || !result.discount) {
        setAppliedDiscount(null);
        setDiscountMessage({
          type: "error",
          text: result.error ?? "Kode diskon tidak valid.",
        });
        return;
      }

      setAppliedDiscount(result.discount);
      setDiscountMessage({
        type: "success",
        text: `Kode ${result.discount.code} diterapkan. Potongan ${formatRupiah(
          result.discount.amount
        )}.`,
      });
    } finally {
      setIsCheckingDiscount(false);
    }
  }

  function handleRemoveDiscount() {
    setAppliedDiscount(null);
    setDiscountInput("");
    setDiscountMessage(null);
  }

  function validateForm(): CheckoutErrors {
    const nextErrors: CheckoutErrors = {};
    if (customerName.trim().length < 2) {
      nextErrors.customerName = "Nama lengkap wajib diisi minimal 2 karakter.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      nextErrors.customerEmail = "Masukkan alamat email yang valid.";
    }
    if (!/^[0-9+]{10,15}$/.test(customerPhone.replace(/[\s-]/g, ""))) {
      nextErrors.customerPhone = "Nomor WhatsApp wajib 10 sampai 15 angka.";
    }
    if (shippingAddress.trim().length < 10) {
      nextErrors.shippingAddress = "Alamat pengiriman minimal 10 karakter.";
    }
    if (!selectedCity) {
      nextErrors.city = "Kota tujuan wajib dipilih dari hasil pencarian.";
    }
    if (shippingError || !activeService) {
      nextErrors.courierService =
        "Ongkos kirim belum tersedia. Coba lagi beberapa saat.";
    }
    return nextErrors;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    const validationErrors = validateForm();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      toast.error("Periksa kembali data formulir checkout Anda.");
      return;
    }

    if (!selectedCity || !activeService) return;

    setIsSubmitting(true);
    try {
      const result = await createOrderAction({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        shippingAddress: shippingAddress.trim(),
        destinationCityId: selectedCity.id,
        destinationCityName: selectedCity.label,
        courier: selectedCourier,
        courierService: activeService.service,
        discountCode: appliedDiscount?.code ?? null,
        paymentMethod: paymentMethod === "transfer_bank" ? "transfer_bank" : "qris",
        paymentBank:
          paymentMethod === "transfer_bank" ? DIRECT_TRANSFER_BANK.code : null,
        items: storageItems,
      });

      if (!result.ok || !result.orderCode) {
        const message =
          result.error ?? "Pesanan belum bisa dibuat. Coba lagi beberapa saat.";
        setSubmitError(message);
        toast.error(message);
        return;
      }

      clearCart();
      toast.success("Pesanan berhasil dibuat. Silakan selesaikan pembayaran.");
      router.push(`/pembayaran/${result.orderCode}`);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!isHydrated || (isSyncing && resolvedItems.length === 0)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <Card className="p-10 text-center">
          <Loader2
            className="mx-auto mb-3 h-7 w-7 animate-spin text-brand-600"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-ink-secondary">
            Menyiapkan ringkasan pesanan Anda...
          </p>
        </Card>
      </div>
    );
  }

  if (resolvedItems.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <Card className="p-10 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <ShoppingCart className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-ink-primary">Checkout</h1>
          <p className="mt-2 text-base text-ink-secondary">
            Keranjang Anda masih kosong. Pilih produk dari katalog sebelum checkout.
          </p>
          <div className="mt-6">
            <Button asChild>
              <Link href="/">Kembali ke Katalog</Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const isOrderDisabled =
    isSubmitting ||
    isLoadingShipping ||
    Boolean(shippingError) ||
    !selectedCity ||
    !activeService;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6">
        <h1 className="text-[28px] font-bold text-ink-primary sm:text-[32px]">
          Checkout
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Isi data penerima, pilih kurir pengiriman, dan tentukan metode pembayaran.
        </p>
      </div>

      {submitError && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-[8px] border border-red-200 bg-status-error-bg p-4 text-sm text-status-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
      >
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <MapPin className="h-5 w-5 text-brand-600" aria-hidden="true" />
                Data Pembeli &amp; Pengiriman
              </CardTitle>
              <CardDescription>
                Bukti pembayaran dan rincian pesanan akan dikirim ke alamat email ini.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="customer-name">Nama Lengkap</Label>
                <Input
                  id="customer-name"
                  name="customerName"
                  autoComplete="name"
                  placeholder="Contoh: Dewi Lestari"
                  value={customerName}
                  onChange={(event) => {
                    setCustomerName(event.target.value);
                    setErrors((prev) => ({ ...prev, customerName: undefined }));
                  }}
                  aria-invalid={Boolean(errors.customerName)}
                  aria-describedby={errors.customerName ? "err-name" : undefined}
                />
                {errors.customerName && (
                  <p id="err-name" role="alert" className="text-sm text-status-error">
                    {errors.customerName}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="customer-email">Email</Label>
                  <Input
                    id="customer-email"
                    name="customerEmail"
                    type="email"
                    autoComplete="email"
                    placeholder="dewi.lestari@contoh.id"
                    value={customerEmail}
                    onChange={(event) => {
                      setCustomerEmail(event.target.value);
                      setErrors((prev) => ({ ...prev, customerEmail: undefined }));
                    }}
                    aria-invalid={Boolean(errors.customerEmail)}
                    aria-describedby={errors.customerEmail ? "err-email" : undefined}
                  />
                  {errors.customerEmail && (
                    <p id="err-email" role="alert" className="text-sm text-status-error">
                      {errors.customerEmail}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="customer-phone">Nomor WhatsApp</Label>
                  <Input
                    id="customer-phone"
                    name="customerPhone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="081234567890"
                    value={customerPhone}
                    onChange={(event) => {
                      setCustomerPhone(event.target.value);
                      setErrors((prev) => ({ ...prev, customerPhone: undefined }));
                    }}
                    aria-invalid={Boolean(errors.customerPhone)}
                    aria-describedby={errors.customerPhone ? "err-phone" : undefined}
                  />
                  {errors.customerPhone && (
                    <p id="err-phone" role="alert" className="text-sm text-status-error">
                      {errors.customerPhone}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="shipping-address">Alamat Lengkap</Label>
                <Textarea
                  id="shipping-address"
                  name="shippingAddress"
                  placeholder="Nama jalan, nomor rumah, RT/RW, kecamatan, dan kode pos"
                  value={shippingAddress}
                  onChange={(event) => {
                    setShippingAddress(event.target.value);
                    setErrors((prev) => ({ ...prev, shippingAddress: undefined }));
                  }}
                  aria-invalid={Boolean(errors.shippingAddress)}
                  aria-describedby={errors.shippingAddress ? "err-address" : undefined}
                />
                {errors.shippingAddress && (
                  <p id="err-address" role="alert" className="text-sm text-status-error">
                    {errors.shippingAddress}
                  </p>
                )}
              </div>

              <div className="relative space-y-1.5">
                <Label htmlFor="destination-city">Kota Tujuan</Label>
                <Input
                  id="destination-city"
                  name="destinationCity"
                  placeholder="Ketik nama kota atau kecamatan, contoh: Bandung"
                  value={cityQuery}
                  onFocus={() => setShowCityDropdown(true)}
                  onChange={(event) => {
                    setCityQuery(event.target.value);
                    setSelectedCity(null);
                    setShowCityDropdown(true);
                  }}
                  aria-invalid={Boolean(errors.city)}
                  aria-describedby={errors.city ? "err-city" : "hint-city"}
                  aria-expanded={showCityDropdown}
                  aria-autocomplete="list"
                />
                <p id="hint-city" className="text-xs text-ink-secondary">
                  Ketik minimal 2 huruf lalu pilih kota tujuan dari daftar RajaOngkir.
                </p>

                {showCityDropdown && cityQuery.trim().length >= 2 && (
                  <ul
                    role="listbox"
                    aria-label="Hasil pencarian kota tujuan"
                    className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-[8px] border border-border-default bg-surface-card p-1 shadow-sm"
                  >
                    {isSearchingCities ? (
                      <li className="flex items-center gap-2 px-3 py-2.5 text-sm text-ink-secondary">
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Mencari kota...
                      </li>
                    ) : citySearchError ? (
                      <li className="px-3 py-2.5 text-sm text-status-error">
                        {citySearchError}
                      </li>
                    ) : cityOptions.length === 0 ? (
                      <li className="px-3 py-2.5 text-sm text-ink-secondary">
                        Kota tidak ditemukan.
                      </li>
                    ) : (
                      cityOptions.map((city) => (
                        <li key={city.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectCity(city)}
                            className="flex w-full flex-col rounded-[6px] px-3 py-2 text-left text-sm text-ink-primary hover:bg-brand-50 hover:text-brand-900 cursor-pointer"
                          >
                            <span className="font-medium">{city.label}</span>
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                )}

                {errors.city && (
                  <p id="err-city" role="alert" className="text-sm text-status-error">
                    {errors.city}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Truck className="h-5 w-5 text-brand-600" aria-hidden="true" />
                Pilihan Kurir &amp; Ongkos Kirim
              </CardTitle>
              <CardDescription>
                Total berat pesanan: {formatBerat(totalWeightGram)}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                role="radiogroup"
                aria-label="Pilihan kurir"
                className="grid grid-cols-3 gap-2.5"
              >
                {allowedCouriers.map((code) => {
                  const isActive = selectedCourier === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => setSelectedCourier(code)}
                      className={cn(
                        "rounded-[8px] border px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer",
                        isActive
                          ? "border-brand-600 bg-brand-50 text-brand-900"
                          : "border-border-default bg-surface-card text-ink-primary hover:bg-surface-page"
                      )}
                    >
                      {getCourierLabel(code)}
                    </button>
                  );
                })}
              </div>

              {!selectedCity ? (
                <p className="rounded-[8px] border border-border-default bg-surface-page p-3.5 text-sm text-ink-secondary">
                  Pilih kota tujuan terlebih dahulu untuk menghitung ongkos kirim.
                </p>
              ) : isLoadingShipping ? (
                <div className="flex items-center gap-2 rounded-[8px] border border-border-default bg-surface-page p-3.5 text-sm text-ink-secondary">
                  <Loader2 className="h-4 w-4 animate-spin text-brand-600" aria-hidden="true" />
                  <span>Menghitung ongkos kirim dari RajaOngkir...</span>
                </div>
              ) : shippingError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-[8px] border border-red-200 bg-status-error-bg p-3.5 text-sm text-status-error"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>{shippingError}</p>
                </div>
              ) : (
                <div className="space-y-2.5" role="radiogroup" aria-label="Layanan kurir">
                  {shippingServices.map((service) => {
                    const isSelected = selectedServiceCode === service.service;
                    return (
                      <button
                        key={`${service.courier}-${service.service}`}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => setSelectedServiceCode(service.service)}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 rounded-[8px] border p-3.5 text-left transition-colors cursor-pointer",
                          isSelected
                            ? "border-brand-600 bg-brand-50"
                            : "border-border-default bg-surface-card hover:bg-surface-page"
                        )}
                      >
                        <div>
                          <p className="text-sm font-semibold text-ink-primary">
                            {getCourierLabel(service.courier)} {service.service}
                          </p>
                          <p className="text-xs text-ink-secondary">
                            {service.description} | Estimasi {service.etd}
                          </p>
                        </div>
                        <span className="text-sm font-bold tabular-nums text-ink-primary">
                          {formatRupiah(service.cost)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <CreditCard className="h-5 w-5 text-brand-600" aria-hidden="true" />
                Metode Pembayaran
              </CardTitle>
              <CardDescription>
                Pilih Transfer Bank BCA atau QRIS. Konfirmasi pembayaran dikirim lewat WhatsApp ({STORE_WHATSAPP.display}).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                role="radiogroup"
                aria-label="Metode pembayaran"
                className="grid grid-cols-1 gap-3 sm:grid-cols-2"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={paymentMethod === "transfer_bank"}
                  onClick={() => setPaymentMethod("transfer_bank")}
                  className={cn(
                    "flex items-start gap-3 rounded-[8px] border p-4 text-left transition-colors cursor-pointer",
                    paymentMethod === "transfer_bank"
                      ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600"
                      : "border-border-default bg-surface-card hover:bg-surface-page"
                  )}
                >
                  <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-ink-primary">
                        {DIRECT_TRANSFER_BANK.label}
                      </p>
                      {paymentMethod === "transfer_bank" && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      Transfer langsung ke rekening {DIRECT_TRANSFER_BANK.bankName}{" "}
                      {DIRECT_TRANSFER_BANK.accountNumber} a.n.{" "}
                      {DIRECT_TRANSFER_BANK.accountHolder}.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={paymentMethod === "qris"}
                  onClick={() => setPaymentMethod("qris")}
                  className={cn(
                    "flex items-start gap-3 rounded-[8px] border p-4 text-left transition-colors cursor-pointer",
                    paymentMethod === "qris"
                      ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600"
                      : "border-border-default bg-surface-card hover:bg-surface-page"
                  )}
                >
                  <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-ink-primary">
                        {QRIS_STATIC_INFO.label}
                      </p>
                      {paymentMethod === "qris" && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      Pindai kode QRIS dengan aplikasi bank atau dompet digital apa saja.
                    </p>
                  </div>
                </button>
              </div>

              {paymentMethod === "transfer_bank" ? (
                <div className="rounded-[8px] border border-brand-200 bg-brand-50/50 p-4 text-sm">
                  <p className="font-semibold text-ink-primary">
                    Rekening Tujuan ({DIRECT_TRANSFER_BANK.bankName})
                  </p>
                  <p className="mt-1 font-mono text-base font-bold text-brand-700">
                    {DIRECT_TRANSFER_BANK.accountNumber}
                  </p>
                  <p className="text-xs text-ink-secondary">
                    Atas Nama: {DIRECT_TRANSFER_BANK.accountHolder}
                  </p>
                </div>
              ) : (
                <div className="rounded-[8px] border border-brand-200 bg-brand-50/50 p-4 text-sm">
                  <p className="font-semibold text-ink-primary">
                    {QRIS_STATIC_INFO.merchantName}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Kode QRIS akan ditampilkan pada halaman pembayaran setelah pesanan dibuat.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-5 lg:sticky lg:top-24">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Tag className="h-5 w-5 text-brand-600" aria-hidden="true" />
                Kode Diskon
              </CardTitle>
              <CardDescription>
                Masukkan satu kode diskon bila Anda memilikinya.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <div className="flex-1">
                  <Label htmlFor="discount-code" className="sr-only">
                    Kode Diskon
                  </Label>
                  <Input
                    id="discount-code"
                    placeholder="Masukkan kode diskon"
                    value={discountInput}
                    disabled={Boolean(appliedDiscount) || isCheckingDiscount}
                    onChange={(event) =>
                      setDiscountInput(event.target.value.toUpperCase())
                    }
                    aria-describedby={discountMessage ? "discount-feedback" : undefined}
                  />
                </div>
                {appliedDiscount ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleRemoveDiscount}
                  >
                    Hapus
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={isCheckingDiscount}
                    onClick={handleApplyDiscount}
                  >
                    {isCheckingDiscount ? "Memeriksa..." : "Terapkan"}
                  </Button>
                )}
              </div>

              {discountMessage && (
                <p
                  id="discount-feedback"
                  role={discountMessage.type === "error" ? "alert" : "status"}
                  className={cn(
                    "flex items-center gap-1.5 text-sm font-medium",
                    discountMessage.type === "error"
                      ? "text-status-error"
                      : "text-status-success"
                  )}
                >
                  {discountMessage.type === "error" ? (
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{discountMessage.text}</span>
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ringkasan Pesanan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="divide-y divide-border-default">
                {resolvedItems.map((item) => (
                  <li
                    key={`${item.slug}-${item.variantId}`}
                    className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-sm"
                  >
                    <div>
                      <p className="font-medium text-ink-primary">
                        {item.productName}
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {item.variantLabel} | {item.quantity} x{" "}
                        {formatRupiah(item.unitPrice)}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums text-ink-primary">
                      {formatRupiah(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="space-y-2 border-t border-border-default pt-4 text-sm">
                <div className="flex items-center justify-between text-ink-secondary">
                  <span>Subtotal produk</span>
                  <span className="font-medium tabular-nums text-ink-primary">
                    {formatRupiah(subtotal)}
                  </span>
                </div>

                {appliedDiscount && (
                  <div className="flex items-center justify-between text-status-success">
                    <span className="flex items-center gap-1.5">
                      Diskon
                      <Badge variant="success">{appliedDiscount.code}</Badge>
                    </span>
                    <span className="font-semibold tabular-nums">
                      -{formatRupiah(discountAmount)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between text-ink-secondary">
                  <span>
                    Ongkos kirim
                    {activeService
                      ? ` (${getCourierLabel(activeService.courier)} ${activeService.service})`
                      : ""}
                  </span>
                  <span className="font-medium tabular-nums text-ink-primary">
                    {activeService ? formatRupiah(shippingCost) : "Belum tersedia"}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-border-default pt-3 text-base font-bold text-ink-primary">
                  <span>Total Bayar</span>
                  <span className="text-lg tabular-nums text-brand-700">
                    {formatRupiah(grandTotal)}
                  </span>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-2">
              <Button
                type="submit"
                size="lg"
                disabled={isOrderDisabled}
                className="w-full"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Membuat Pesanan...
                  </>
                ) : (
                  "Buat Pesanan"
                )}
              </Button>
              <Button variant="outline" className="w-full" asChild>
                <Link href="/keranjang">Kembali ke Keranjang</Link>
              </Button>
            </CardFooter>
          </Card>
        </div>
      </form>
    </div>
  );
}
