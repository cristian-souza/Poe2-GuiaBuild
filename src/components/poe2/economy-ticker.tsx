import { TrendingDown, TrendingUp } from "lucide-react";
import type { Poe2EconomySnapshot } from "@/lib/poe2-api";
import { getCurrencyIconUrls } from "@/lib/poe2-assets";
import { GameAssetImage } from "./game-asset-image";
import { Poe2OrbIcon } from "./poe2-icons";

export function EconomyTicker({
  economy,
}: {
  economy: Poe2EconomySnapshot;
}) {
  return (
    <section
      aria-label="Cotações do Currency Exchange PoE 2"
      className="rounded-xl border border-white/10 bg-[#232333] p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Poe2OrbIcon className="h-5 w-5 shrink-0 drop-shadow-[0_0_6px_rgba(242,191,67,0.35)]" />
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white">
            Economia PoE 2 — Currency Exchange
          </h2>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-[#a9a9b8]">
          <span>{economy.league}</span>
          <span
            className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
              economy.source === "ggg-live"
                ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-300"
                : "border-[#f2bf43]/35 bg-[#f2bf43]/10 text-[#f2bf43]"
            }`}
          >
            {economy.source === "ggg-live" ? "GGG Live" : "Referência 1.0"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {economy.rates.map((rate) => {
          const isUp = rate.change24hPct >= 0;
          return (
            <div
              key={rate.id}
              className="rounded-lg border border-white/5 bg-[#1b1b2b] p-3"
            >
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#12121f] p-1">
                  <GameAssetImage
                    urls={getCurrencyIconUrls(rate.id)}
                    alt={rate.nameEn}
                    fallbackKind="currency"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">
                    {rate.namePt}
                  </p>
                  <p className="truncate font-mono text-[10px] text-[#a9a9b8]">
                    {rate.nameEn}
                  </p>
                </div>
              </div>

              <div className="mt-2.5 flex items-baseline justify-between gap-1 border-t border-white/5 pt-2">
                <span className="font-mono text-sm font-bold text-[#f2bf43]">
                  {rate.id === "exalted"
                    ? "1 Ex"
                    : rate.divineValue >= 1
                      ? `${rate.divineValue} Div`
                      : `${rate.exaltedValue} Ex`}
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold ${
                    isUp ? "text-emerald-400" : "text-[#e03e48]"
                  }`}
                >
                  {isUp ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {isUp ? "+" : ""}
                  {rate.change24hPct}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
