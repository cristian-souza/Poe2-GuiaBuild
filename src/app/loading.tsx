import { BrandLogoMark } from "@/components/layout/brand-logo";

export default function GlobalLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Carregando página">
      <div className="flex flex-col items-center justify-center rounded-2xl border border-[#f2bf43]/20 bg-gradient-to-b from-[#1f1f30] to-[#171726] px-6 py-10 text-center">
        <div className="relative flex h-16 w-16 items-center justify-center">
          <span
            aria-hidden="true"
            className="animate-brand-aura pointer-events-none absolute inset-0 rounded-full bg-[#fc7c00]/30 blur-xl"
          />
          <span
            aria-hidden="true"
            className="animate-brand-orbit pointer-events-none absolute -inset-2 rounded-full border border-dashed border-[#f2bf43]/35"
          />
          <BrandLogoMark className="animate-brand-float relative h-14 w-14 drop-shadow-[0_4px_14px_rgba(242,191,67,0.3)]" />
        </div>
        <p className="mt-4 font-display text-sm font-bold tracking-wider text-[#f2bf43]">
          Carregando PoE2 GuiaBuild...
        </p>
        <p className="mt-1 text-xs text-[#a9a9b8]">
          Preparando builds, passivas e dados de Wraeclast
        </p>
      </div>

      <div className="grid gap-4 animate-pulse sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-52 rounded-xl border border-white/10 bg-[#232333]" />
        <div className="h-52 rounded-xl border border-white/10 bg-[#232333]" />
        <div className="h-52 rounded-xl border border-white/10 bg-[#232333]" />
      </div>
    </div>
  );
}
