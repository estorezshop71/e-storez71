import Image from "next/image";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProductImageProps {
  src: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}

export function ProductImage({
  src,
  alt,
  className,
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  priority = false,
}: ProductImageProps) {
  if (!src) {
    return (
      <div
        role="img"
        aria-label={`${alt} - Belum ada gambar`}
        className={cn(
          "flex flex-col items-center justify-center gap-2 bg-slate-100 text-ink-secondary select-none",
          className
        )}
      >
        <ImageOff className="h-7 w-7 text-slate-400" aria-hidden="true" />
        <span className="text-xs font-medium text-ink-secondary">
          Belum ada gambar
        </span>
      </div>
    );
  }

  const isLocalBlob = src.startsWith("blob:") || src.startsWith("data:");

  return (
    <div className={cn("relative overflow-hidden bg-slate-100", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        unoptimized={isLocalBlob}
        className="object-cover"
      />
    </div>
  );
}
