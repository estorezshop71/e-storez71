"use client";

import * as React from "react";
import type { CartStorageItem, ResolvedCartItem } from "@/lib/types";

const CART_STORAGE_KEY = "e-storez71-cart";

interface CartContextValue {
  storageItems: CartStorageItem[];
  resolvedItems: ResolvedCartItem[];
  totalItemCount: number;
  subtotal: number;
  totalWeightGram: number;
  isHydrated: boolean;
  isSyncing: boolean;
  removedNotice: string | null;
  clearRemovedNotice: () => void;
  refreshCartFromServer: () => Promise<void>;
  addItem: (params: {
    slug: string;
    variantId: string;
    quantity: number;
    maxStock: number;
    productName: string;
    variantLabel: string;
  }) => { ok: boolean; message: string };
  updateQuantity: (
    slug: string,
    variantId: string,
    quantity: number
  ) => { ok: boolean; message?: string };
  removeItem: (slug: string, variantId: string) => void;
  clearCart: () => void;
}

const CartContext = React.createContext<CartContextValue | null>(null);

function readCartFromStorage(): CartStorageItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartStorageItem =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as CartStorageItem).slug === "string" &&
        typeof (item as CartStorageItem).variant_id === "string" &&
        typeof (item as CartStorageItem).quantity === "number" &&
        (item as CartStorageItem).quantity >= 1
    );
  } catch {
    return [];
  }
}

function writeCartToStorage(items: CartStorageItem[]) {
  if (typeof window === "undefined") return;
  try {
    // Hanya menyimpan slug, variant_id, dan jumlah (tidak menyimpan harga atau label varian).
    const sanitized: CartStorageItem[] = items.map((item) => ({
      slug: item.slug,
      variant_id: item.variant_id,
      quantity: Math.max(1, Math.trunc(item.quantity)),
    }));
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Abaikan jika browser memblokir penyimpanan lokal.
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [storageItems, setStorageItems] = React.useState<CartStorageItem[]>([]);
  const [resolvedItems, setResolvedItems] = React.useState<ResolvedCartItem[]>([]);
  const [isHydrated, setIsHydrated] = React.useState(false);
  const [isSyncing, setIsSyncing] = React.useState(false);
  const [removedNotice, setRemovedNotice] = React.useState<string | null>(null);

  const syncWithServer = React.useCallback(async (entries: CartStorageItem[]) => {
    if (entries.length === 0) {
      setResolvedItems([]);
      return;
    }

    setIsSyncing(true);
    try {
      const response = await fetch("/api/cart/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: entries }),
        cache: "no-store",
      });

      if (!response.ok) {
        return;
      }

      const data = (await response.json()) as {
        items: ResolvedCartItem[];
        removedCount: number;
      };

      setResolvedItems(data.items);

      const syncedEntries: CartStorageItem[] = data.items.map((item) => ({
        slug: item.slug,
        variant_id: item.variantId,
        quantity: item.quantity,
      }));
      setStorageItems(syncedEntries);
      writeCartToStorage(syncedEntries);

      if (data.removedCount > 0) {
        setRemovedNotice(
          "Beberapa produk tidak lagi tersedia dan dihapus dari keranjang"
        );
      }
    } finally {
      setIsSyncing(false);
    }
  }, []);

  React.useEffect(() => {
    const initial = readCartFromStorage();
    setStorageItems(initial);
    setIsHydrated(true);
    if (initial.length > 0) {
      void syncWithServer(initial);
    }
  }, [syncWithServer]);

  const refreshCartFromServer = React.useCallback(async () => {
    const current = readCartFromStorage();
    setStorageItems(current);
    await syncWithServer(current);
  }, [syncWithServer]);

  const addItem = React.useCallback(
    (params: {
      slug: string;
      variantId: string;
      quantity: number;
      maxStock: number;
      productName: string;
      variantLabel: string;
    }) => {
      if (params.maxStock <= 0) {
        return { ok: false, message: "Stok varian yang dipilih sudah habis." };
      }

      const current = readCartFromStorage();
      const existingIndex = current.findIndex(
        (e) => e.slug === params.slug && e.variant_id === params.variantId
      );

      let cappedMessage = "";
      let nextEntries: CartStorageItem[];

      if (existingIndex === -1) {
        const finalQty = Math.min(Math.max(1, params.quantity), params.maxStock);
        if (params.quantity > params.maxStock) {
          cappedMessage = `Stok tersisa hanya ${params.maxStock}.`;
        }
        nextEntries = [
          ...current,
          {
            slug: params.slug,
            variant_id: params.variantId,
            quantity: finalQty,
          },
        ];
      } else {
        nextEntries = [...current];
        const merged = nextEntries[existingIndex].quantity + params.quantity;
        const finalQty = Math.min(merged, params.maxStock);
        if (merged > params.maxStock) {
          cappedMessage = `Stok tersisa hanya ${params.maxStock}.`;
        }
        nextEntries[existingIndex] = {
          ...nextEntries[existingIndex],
          quantity: finalQty,
        };
      }

      setStorageItems(nextEntries);
      writeCartToStorage(nextEntries);
      void syncWithServer(nextEntries);

      return {
        ok: true,
        message:
          cappedMessage ||
          `${params.productName} (${params.variantLabel}) ditambahkan ke keranjang.`,
      };
    },
    [syncWithServer]
  );

  const updateQuantity = React.useCallback(
    (slug: string, variantId: string, quantity: number) => {
      const target = resolvedItems.find(
        (item) => item.slug === slug && item.variantId === variantId
      );

      if (quantity < 1) {
        const filtered = storageItems.filter(
          (e) => !(e.slug === slug && e.variant_id === variantId)
        );
        setStorageItems(filtered);
        setResolvedItems((prev) =>
          prev.filter((item) => !(item.slug === slug && item.variantId === variantId))
        );
        writeCartToStorage(filtered);
        return { ok: true };
      }

      if (target && quantity > target.stock) {
        const clamped = target.stock;
        const nextEntries = storageItems.map((e) =>
          e.slug === slug && e.variant_id === variantId
            ? { ...e, quantity: clamped }
            : e
        );
        setStorageItems(nextEntries);
        setResolvedItems((prev) =>
          prev.map((item) =>
            item.slug === slug && item.variantId === variantId
              ? {
                  ...item,
                  quantity: clamped,
                  lineTotal: item.unitPrice * clamped,
                  lineWeightGram: item.weightGram * clamped,
                }
              : item
          )
        );
        writeCartToStorage(nextEntries);
        return { ok: false, message: `Stok tersisa hanya ${target.stock}.` };
      }

      const nextEntries = storageItems.map((e) =>
        e.slug === slug && e.variant_id === variantId ? { ...e, quantity } : e
      );
      setStorageItems(nextEntries);
      setResolvedItems((prev) =>
        prev.map((item) =>
          item.slug === slug && item.variantId === variantId
            ? {
                ...item,
                quantity,
                lineTotal: item.unitPrice * quantity,
                lineWeightGram: item.weightGram * quantity,
              }
            : item
        )
      );
      writeCartToStorage(nextEntries);
      return { ok: true };
    },
    [resolvedItems, storageItems]
  );

  const removeItem = React.useCallback(
    (slug: string, variantId: string) => {
      const nextEntries = storageItems.filter(
        (e) => !(e.slug === slug && e.variant_id === variantId)
      );
      setStorageItems(nextEntries);
      setResolvedItems((prev) =>
        prev.filter((item) => !(item.slug === slug && item.variantId === variantId))
      );
      writeCartToStorage(nextEntries);
    },
    [storageItems]
  );

  const clearCart = React.useCallback(() => {
    setStorageItems([]);
    setResolvedItems([]);
    writeCartToStorage([]);
  }, []);

  const clearRemovedNotice = React.useCallback(() => {
    setRemovedNotice(null);
  }, []);

  const totalItemCount = React.useMemo(
    () => storageItems.reduce((sum, item) => sum + item.quantity, 0),
    [storageItems]
  );

  const subtotal = React.useMemo(
    () => resolvedItems.reduce((sum, item) => sum + item.lineTotal, 0),
    [resolvedItems]
  );

  const totalWeightGram = React.useMemo(
    () => resolvedItems.reduce((sum, item) => sum + item.lineWeightGram, 0),
    [resolvedItems]
  );

  const value = React.useMemo<CartContextValue>(
    () => ({
      storageItems,
      resolvedItems,
      totalItemCount,
      subtotal,
      totalWeightGram,
      isHydrated,
      isSyncing,
      removedNotice,
      clearRemovedNotice,
      refreshCartFromServer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      storageItems,
      resolvedItems,
      totalItemCount,
      subtotal,
      totalWeightGram,
      isHydrated,
      isSyncing,
      removedNotice,
      clearRemovedNotice,
      refreshCartFromServer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = React.useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart harus dipakai di dalam CartProvider");
  }
  return ctx;
}
