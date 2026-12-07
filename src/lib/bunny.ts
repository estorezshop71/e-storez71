import crypto from "node:crypto";

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export interface BunnyUploadResult {
  ok: true;
  url: string;
}

export interface BunnyUploadError {
  ok: false;
  error: string;
}

export async function uploadProductImageToBunny(
  file: File
): Promise<BunnyUploadResult | BunnyUploadError> {
  const extension = ALLOWED_MIME_TYPES[file.type];
  if (!extension) {
    return { ok: false, error: "Format gambar harus JPG, PNG, atau WEBP." };
  }

  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: "Ukuran gambar maksimal 2 MB." };
  }

  const storageZone = process.env.BUNNY_STORAGE_ZONE?.trim();
  const accessKey = process.env.BUNNY_STORAGE_ACCESS_KEY?.trim();
  const region = process.env.BUNNY_STORAGE_REGION?.trim();
  const cdnUrl = process.env.BUNNY_CDN_URL?.trim();

  if (!storageZone || !accessKey || !cdnUrl) {
    return {
      ok: false,
      error:
        "Konfigurasi Bunny Storage belum lengkap di server. Simpan produk tanpa gambar atau lengkapi variabel Bunny di .env.",
    };
  }

  const hostPrefix = region && region !== "de" ? `${region}.` : "";
  const fileName = `products/${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${extension}`;
  const uploadUrl = `https://${hostPrefix}storage.bunnycdn.com/${encodeURIComponent(storageZone)}/${fileName}`;

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const response = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        AccessKey: accessKey,
        "Content-Type": file.type,
      },
      body: buffer,
    });

    if (!response.ok) {
      const bodyText = await response.text().catch(() => "");
      console.error("Bunny Storage upload gagal:", response.status, bodyText);
      return {
        ok: false,
        error: "Gagal mengunggah gambar produk ke penyimpanan. Coba lagi.",
      };
    }

    const baseCdn = cdnUrl.replace(/\/+$/, "");
    return {
      ok: true,
      url: `${baseCdn}/${fileName}`,
    };
  } catch (error: unknown) {
    console.error("Bunny Storage upload error:", error);
    return {
      ok: false,
      error: "Gagal terhubung ke layanan penyimpanan gambar.",
    };
  }
}
