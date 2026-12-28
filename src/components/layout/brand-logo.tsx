import { useId } from "react";

interface BrandLogoMarkProps {
  className?: string;
}

/**
 * Emblema vetorial estilizado do PoE2 GuiaBuild:
 * Moldura octogonal dourada inspirada nos encaixes (Keystone Sockets) de Path of Exile 2,
 * envolvendo uma chama forjada e uma gema de habilidade facetada no núcleo.
 */
export function BrandLogoMark({ className = "h-10 w-10" }: BrandLogoMarkProps) {
  const uid = useId().replace(/:/g, "");
  const bgId = `poe2-bg-${uid}`;
  const goldId = `poe2-gold-${uid}`;
  const goldInnerId = `poe2-gold-in-${uid}`;
  const flameOuterId = `poe2-flame-out-${uid}`;
  const flameInnerId = `poe2-flame-in-${uid}`;
  const gemTopId = `poe2-gem-top-${uid}`;
  const gemBottomId = `poe2-gem-bot-${uid}`;
  const glowId = `poe2-glow-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        {/* Fundo obsidiana profundo */}
        <radialGradient id={bgId} cx="50%" cy="42%" r="60%">
          <stop offset="0%" stopColor="#2a243d" />
          <stop offset="65%" stopColor="#171626" />
          <stop offset="100%" stopColor="#0e0e19" />
        </radialGradient>

        {/* Ouro forjado para a moldura externa */}
        <linearGradient id={goldId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff1b8" />
          <stop offset="32%" stopColor="#f2bf43" />
          <stop offset="72%" stopColor="#fc7c00" />
          <stop offset="100%" stopColor="#9c4808" />
        </linearGradient>

        {/* Aro interno sutil */}
        <linearGradient id={goldInnerId} x1="14" y1="12" x2="50" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f2bf43" stopOpacity="0.65" />
          <stop offset="50%" stopColor="#fc7c00" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#f2bf43" stopOpacity="0.55" />
        </linearGradient>

        {/* Chama externa âmbar-carmesim */}
        <linearGradient id={flameOuterId} x1="32" y1="12" x2="32" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff2b2" />
          <stop offset="35%" stopColor="#f2bf43" />
          <stop offset="72%" stopColor="#fc7c00" />
          <stop offset="100%" stopColor="#d9323d" />
        </linearGradient>

        {/* Chama interna luminosa */}
        <linearGradient id={flameInnerId} x1="32" y1="20" x2="32" y2="49" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="40%" stopColor="#ffe58f" />
          <stop offset="100%" stopColor="#fc7c00" />
        </linearGradient>

        {/* Gema central facetada */}
        <linearGradient id={gemTopId} x1="26" y1="28" x2="38" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff8d6" />
          <stop offset="55%" stopColor="#f2bf43" />
          <stop offset="100%" stopColor="#e8740c" />
        </linearGradient>

        <linearGradient id={gemBottomId} x1="32" y1="35" x2="38" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fc7c00" />
          <stop offset="100%" stopColor="#b8202c" />
        </linearGradient>

        {/* Brilho suave central */}
        <radialGradient id={glowId} cx="50%" cy="54%" r="42%">
          <stop offset="0%" stopColor="#fc7c00" stopOpacity="0.38" />
          <stop offset="60%" stopColor="#f2bf43" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#12121f" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Escudo octogonal chanfrado (base) */}
      <path
        d="M20.5 4.5H43.5L59.5 20.5V43.5L43.5 59.5H20.5L4.5 43.5V20.5L20.5 4.5Z"
        fill={`url(#${bgId})`}
        stroke={`url(#${goldId})`}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Brilho ambiente interno */}
      <circle cx="32" cy="34" r="22" fill={`url(#${glowId})`} />

      {/* Moldura octogonal interna (encaixe rúnico) */}
      <path
        d="M22.5 9.2H41.5L54.8 22.5V41.5L41.5 54.8H22.5L9.2 41.5V22.5L22.5 9.2Z"
        stroke={`url(#${goldInnerId})`}
        strokeWidth="1.15"
        strokeLinejoin="round"
      />

      {/* Anel da árvore de passivas com 4 nós cardeais */}
      <circle
        cx="32"
        cy="32"
        r="20.5"
        stroke="#f2bf43"
        strokeOpacity="0.22"
        strokeWidth="0.9"
        strokeDasharray="3 3"
      />
      <circle cx="32" cy="9.2" r="2" fill="#f2bf43" />
      <circle cx="32" cy="54.8" r="2" fill="#fc7c00" />
      <circle cx="9.2" cy="32" r="1.8" fill="#f2bf43" fillOpacity="0.85" />
      <circle cx="54.8" cy="32" r="1.8" fill="#f2bf43" fillOpacity="0.85" />

      {/* Chama estilizada principal (forjada em silhueta afiada) */}
      <path
        d="M32.4 12.2C32.9 18.6 27.6 22.1 26.8 27.2C26.4 29.8 27.6 31.8 28.4 33C25.3 31.3 23.6 27.9 23.9 23.8C19.3 27.6 17.5 33.4 18.8 39.2C20.2 45.7 25.6 50.6 32.1 50.8C39.2 51 45.2 45.7 45.8 38.4C46.3 32.2 43.1 26.8 39.4 23.4C39.6 26.5 38.4 28.9 36.6 30.3C38.6 24.4 37.2 16.9 32.4 12.2Z"
        fill={`url(#${flameOuterId})`}
      />

      {/* Língua interna de fogo para contraste e profundidade */}
      <path
        d="M32.2 21.8C34.8 26.3 36.1 29.8 35.4 33.7C37.1 32.5 38.4 30.6 38.8 28.5C41.4 31.8 42.3 36.1 41.3 40.3C40.1 45.2 36.3 48.3 32 48.3C27.5 48.3 23.7 45 22.9 40.2C22.2 36.3 23.7 32.2 26.2 29.6C26 32.1 27.2 34.1 28.9 35.1C28.4 30.4 30.2 25.4 32.2 21.8Z"
        fill={`url(#${flameInnerId})`}
        fillOpacity="0.88"
      />

      {/* Gema de Habilidade (Skill Gem) facetada no núcleo */}
      <path
        d="M32 28.2L38.4 37.6L32 47.4L25.6 37.6L32 28.2Z"
        fill="#161424"
        stroke="#fff3c4"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Faceta superior esquerda iluminada */}
      <path
        d="M32 29.6L32 37.6L26.9 37.6L32 29.6Z"
        fill={`url(#${gemTopId})`}
      />
      {/* Faceta superior direita */}
      <path
        d="M32 29.6L37.1 37.6L32 37.6L32 29.6Z"
        fill="#f2bf43"
        fillOpacity="0.9"
      />
      {/* Faceta inferior esquerda */}
      <path
        d="M26.9 37.6L32 37.6L32 45.8L26.9 37.6Z"
        fill="#e86a12"
      />
      {/* Faceta inferior direita sombreada */}
      <path
        d="M32 37.6L37.1 37.6L32 45.8L32 37.6Z"
        fill={`url(#${gemBottomId})`}
      />
      {/* Brilho especular central da gema */}
      <path
        d="M32 32.5L33.9 37.4L32 41.6L30.1 37.4L32 32.5Z"
        fill="#fffbe6"
        fillOpacity="0.82"
      />

      {/* Faíscas sutis */}
      <circle cx="22.5" cy="19.5" r="1.15" fill="#ffe58f" fillOpacity="0.9" />
      <circle cx="42.5" cy="18.2" r="1" fill="#f2bf43" fillOpacity="0.85" />
    </svg>
  );
}

interface BrandLogoProps {
  patchCode?: string;
  compact?: boolean;
}

/**
 * Logo completa (Emblema + Wordmark estilizado) para Header e Footer.
 */
export function BrandLogo({ patchCode, compact = false }: BrandLogoProps) {
  if (compact) {
    return (
      <span className="inline-flex items-center gap-2.5">
        <BrandLogoMark className="h-7 w-7 shrink-0 drop-shadow-[0_0_8px_rgba(242,191,67,0.28)]" />
        <span className="font-display text-base font-bold tracking-wide text-white">
          PoE2 <span className="text-[#f2bf43]">GuiaBuild</span>
        </span>
      </span>
    );
  }

  return (
    <span className="group inline-flex shrink-0 items-center gap-2 sm:gap-3">
      <span className="relative flex h-8 w-8 shrink-0 items-center justify-center transition-transform duration-200 group-hover:scale-105 sm:h-10 sm:w-10">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl bg-[#fc7c00]/20 opacity-70 blur-md transition-opacity duration-200 group-hover:opacity-100"
        />
        <BrandLogoMark className="relative h-8 w-8 drop-shadow-[0_2px_10px_rgba(252,124,0,0.28)] sm:h-10 sm:w-10" />
      </span>

      <span className="flex flex-col leading-none whitespace-nowrap">
        <span className="font-display text-sm font-bold tracking-wide text-white sm:text-[19px]">
          PoE2 <span className="text-[#f2bf43]">GuiaBuild</span>
        </span>
        {patchCode && (
          <span className="mt-0.5 flex items-center gap-1 font-sans text-[9px] font-semibold uppercase tracking-[0.11em] text-[#a9a9b8] sm:mt-1 sm:gap-1.5 sm:text-[10px] sm:tracking-[0.14em]">
            <span>Brasil</span>
            <span className="h-1 w-1 rounded-full bg-[#f2bf43]" aria-hidden="true" />
            <span className="text-[#ceced6]">Patch {patchCode}</span>
          </span>
        )}
      </span>
    </span>
  );
}
