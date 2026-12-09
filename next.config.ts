import type { NextConfig } from "next";

const remotePatterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
  {
    protocol: "https",
    hostname: "**.public.blob.vercel-storage.com",
  },
  {
    protocol: "https",
    hostname: "**.blob.vercel-storage.com",
  },
  {
    protocol: "https",
    hostname: "**.b-cdn.net",
  },
];

if (process.env.BUNNY_CDN_URL) {
  try {
    const cdnHost = new URL(process.env.BUNNY_CDN_URL).hostname;
    if (cdnHost && !cdnHost.endsWith(".b-cdn.net")) {
      remotePatterns.push({
        protocol: "https",
        hostname: cdnHost,
      });
    }
  } catch {
    // Abaikan jika BUNNY_CDN_URL belum berupa URL valid saat build awal.
  }
}

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "3mb",
    },
  },
  images: {
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns,
  },
};

export default nextConfig;

