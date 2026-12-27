"use client";

import { useEffect, useRef, useState } from "react";
import { Shield, Sparkles, Flame, Coins, User } from "lucide-react";

interface GameAssetImageProps {
  urls: string[];
  alt: string;
  className?: string;
  fallbackKind?: "character" | "item" | "gem" | "currency";
}

export function GameAssetImage({
  urls,
  alt,
  className = "h-12 w-12 object-contain",
  fallbackKind = "item",
}: GameAssetImageProps) {
  const [idx, setIdx] = useState(0);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const primaryUrl = urls[0] ?? "";

  useEffect(() => {
    setIdx(0);
  }, [primaryUrl]);

  const currentUrl = urls[idx];

  // Se a imagem SSR falhou antes da hidratação do React, o evento onError não dispara;
  // detectamos complete && naturalWidth === 0 para acionar o próximo fallback.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      setIdx((prev) => prev + 1);
    }
  }, [currentUrl]);

  if (!currentUrl) {
    const Icon =
      fallbackKind === "character"
        ? User
        : fallbackKind === "gem"
          ? Flame
          : fallbackKind === "currency"
            ? Coins
            : fallbackKind === "item"
              ? Shield
              : Sparkles;
    return (
      <div
        aria-label={alt}
        className={`flex items-center justify-center rounded-lg border border-white/10 bg-[#1b1b2b] text-[#f2bf43]/80 ${className}`}
      >
        <Icon className="h-5 w-5" />
      </div>
    );
  }

  return (
    <img
      ref={imgRef}
      src={currentUrl}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setIdx((prev) => prev + 1)}
      className={className}
    />
  );
}
