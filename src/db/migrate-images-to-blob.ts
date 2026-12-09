import "dotenv/config";
import { eq } from "drizzle-orm";
import { put } from "@vercel/blob";
import { db, pool } from "./index";
import { products } from "./schema";

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

async function main() {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (!token) {
    throw new Error("BLOB_READ_WRITE_TOKEN belum diatur di .env.");
  }

  try {
    const rows = await db
      .select({
        id: products.id,
        name: products.name,
        slug: products.slug,
        imageUrl: products.imageUrl,
      })
      .from(products);

    let migratedCount = 0;
    let skippedCount = 0;

    for (const row of rows) {
      if (!row.imageUrl) {
        skippedCount += 1;
        continue;
      }

      if (row.imageUrl.includes("blob.vercel-storage.com")) {
        process.stdout.write(`SKIP (sudah di Vercel Blob): ${row.name}\n`);
        skippedCount += 1;
        continue;
      }

      const res = await fetch(row.imageUrl, {
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) {
        throw new Error(
          `Gagal mengunduh gambar untuk ${row.name} (${row.imageUrl}): HTTP ${res.status}`
        );
      }

      const contentType =
        res.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ??
        "image/webp";
      const ext = MIME_TO_EXT[contentType] ?? "webp";
      const mime = contentType === "image/jpg" ? "image/jpeg" : contentType;
      const buffer = Buffer.from(await res.arrayBuffer());

      const blob = await put(`products/${row.slug}.${ext}`, buffer, {
        access: "public",
        contentType: mime,
        addRandomSuffix: true,
        token,
      });

      await db
        .update(products)
        .set({ imageUrl: blob.url, updatedAt: new Date() })
        .where(eq(products.id, row.id));

      migratedCount += 1;
      process.stdout.write(`OK: ${row.name} -> ${blob.url}\n`);
    }

    process.stdout.write(
      `Selesai. Termigrasi: ${migratedCount}, dilewati: ${skippedCount}.\n`
    );
  } finally {
    await pool.end();
  }
}

main().catch((err: unknown) => {
  process.stderr.write(
    `Migrasi ke Vercel Blob gagal: ${err instanceof Error ? err.message : String(err)}\n`
  );
  process.exit(1);
});
