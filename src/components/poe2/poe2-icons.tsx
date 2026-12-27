import { useId } from "react";

interface Poe2IconProps {
  className?: string;
}

/**
 * Orbe Divino / Exaltado estilizado para Economia & Currency Exchange.
 */
export function Poe2OrbIcon({ className = "h-5 w-5" }: Poe2IconProps) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`orb-bg-${uid}`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#fff3b8" />
          <stop offset="45%" stopColor="#f2bf43" />
          <stop offset="85%" stopColor="#fc7c00" />
          <stop offset="100%" stopColor="#8c3d08" />
        </radialGradient>
      </defs>
      <circle
        cx="16"
        cy="16"
        r="13.5"
        fill="#161526"
        stroke="#f2bf43"
        strokeWidth="1.6"
      />
      <circle
        cx="16"
        cy="16"
        r="9.6"
        fill={`url(#orb-bg-${uid})`}
        stroke="#fff3c4"
        strokeOpacity="0.6"
        strokeWidth="0.9"
      />
      <path
        d="M16 9.5L19.4 16L16 22.5L12.6 16L16 9.5Z"
        fill="#161526"
        fillOpacity="0.8"
      />
      <path d="M16 12L17.8 16L16 20L14.2 16L16 12Z" fill="#fff8d6" />
      <circle cx="16" cy="4.2" r="1.1" fill="#f2bf43" />
      <circle cx="16" cy="27.8" r="1.1" fill="#fc7c00" />
    </svg>
  );
}

/**
 * Escudo de Conquistador com gema dourada para Builds Verificadas.
 */
export function Poe2ShieldCrestIcon({ className = "h-5 w-5" }: Poe2IconProps) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sh-gold-${uid}`} x1="5" y1="3" x2="27" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff1b8" />
          <stop offset="50%" stopColor="#f2bf43" />
          <stop offset="100%" stopColor="#fc7c00" />
        </linearGradient>
      </defs>
      <path
        d="M16 2.8L27 6.8V15.4C27 22.2 22.3 26.8 16 29.2C9.7 26.8 5 22.2 5 15.4V6.8L16 2.8Z"
        fill="#161526"
        stroke={`url(#sh-gold-${uid})`}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M16 6.2L23.5 9V15.2C23.5 20.1 20.3 23.5 16 25.4C11.7 23.5 8.5 20.1 8.5 15.2V9L16 6.2Z"
        fill="#222038"
        stroke="#f2bf43"
        strokeOpacity="0.35"
        strokeWidth="1"
      />
      <path
        d="M16 9.8L20 15.5L16 21.5L12 15.5L16 9.8Z"
        fill={`url(#sh-gold-${uid})`}
      />
      <path d="M16 12.2L17.9 15.5L16 18.8L14.1 15.5L16 12.2Z" fill="#fff8d6" />
    </svg>
  );
}

/**
 * Grimório Rúnico para Guias, Progressão e Glossário.
 */
export function Poe2GrimoireIcon({ className = "h-5 w-5" }: Poe2IconProps) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`gr-arc-${uid}`} x1="6" y1="4" x2="26" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="55%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>
      <path
        d="M6.5 6.5C6.5 5.1 7.6 4 9 4H24.5V26.5H9C7.6 26.5 6.5 25.4 6.5 24V6.5Z"
        fill="#161526"
        stroke={`url(#gr-arc-${uid})`}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M10.5 4V26.5" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="1.2" />
      <path
        d="M17.5 10L20.8 15.2L17.5 20.5L14.2 15.2L17.5 10Z"
        fill={`url(#gr-arc-${uid})`}
      />
      <path d="M17.5 12.4L19 15.2L17.5 18L16 15.2L17.5 12.4Z" fill="#e0f2fe" />
      <path d="M9 26.5H24.5V28.5H9C7.6 28.5 6.5 27.6 6.5 26.5" stroke="#f2bf43" strokeWidth="1.3" />
    </svg>
  );
}

/**
 * Coroa de Conquistador para Tier List, Ranking e Meta.
 */
export function Poe2CrownCrestIcon({ className = "h-5 w-5" }: Poe2IconProps) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`cr-gold-${uid}`} x1="4" y1="6" x2="28" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff2b8" />
          <stop offset="45%" stopColor="#f2bf43" />
          <stop offset="100%" stopColor="#fc7c00" />
        </linearGradient>
      </defs>
      <path
        d="M4.5 22.5L7 10.5L12.5 15.5L16 7.5L19.5 15.5L25 10.5L27.5 22.5H4.5Z"
        fill="#161526"
        stroke={`url(#cr-gold-${uid})`}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M6.8 22.5H25.2V25.5H6.8V22.5Z"
        fill={`url(#cr-gold-${uid})`}
      />
      <circle cx="16" cy="5.5" r="1.6" fill="#fff2b8" />
      <circle cx="6.8" cy="8.8" r="1.3" fill="#f2bf43" />
      <circle cx="25.2" cy="8.8" r="1.3" fill="#f2bf43" />
      <path d="M16 13.8L18 17.4L16 20.4L14 17.4L16 13.8Z" fill="#fc7c00" />
    </svg>
  );
}

/**
 * Relíquia / Gema Única facetada em bronze-ouro para o Catálogo de Itens Únicos.
 */
export function Poe2RelicGemIcon({ className = "h-5 w-5" }: Poe2IconProps) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`rel-br-${uid}`} x1="6" y1="4" x2="26" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f2bf43" />
          <stop offset="50%" stopColor="#d97736" />
          <stop offset="100%" stopColor="#9c4516" />
        </linearGradient>
      </defs>
      <path
        d="M16 3L27 12L22.5 27.5H9.5L5 12L16 3Z"
        fill="#191522"
        stroke={`url(#rel-br-${uid})`}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M16 7L22.5 13L19.5 24H12.5L9.5 13L16 7Z" fill={`url(#rel-br-${uid})`} fillOpacity="0.85" />
      <path d="M16 7L16 15.5L9.5 13L16 7Z" fill="#fff2b8" fillOpacity="0.55" />
      <path d="M16 11.5L18.5 15.8L16 20.5L13.5 15.8L16 11.5Z" fill="#fff8dc" fillOpacity="0.85" />
    </svg>
  );
}

/**
 * Cidadela / Castelo de Wraeclast com portal dourado para Castelos do Endgame.
 */
export function Poe2CastleCitadelIcon({ className = "h-5 w-5" }: Poe2IconProps) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`cas-gold-${uid}`} x1="5" y1="4" x2="27" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff1b8" />
          <stop offset="50%" stopColor="#f2bf43" />
          <stop offset="100%" stopColor="#fc7c00" />
        </linearGradient>
      </defs>
      <path
        d="M6 27V11H9V7.5H12.5V11H14.5V6H17.5V11H19.5V7.5H23V11H26V27H6Z"
        fill="#161526"
        stroke={`url(#cas-gold-${uid})`}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M13 27V20.5C13 18.8 14.3 17.5 16 17.5C17.7 17.5 19 18.8 19 20.5V27H13Z"
        fill={`url(#cas-gold-${uid})`}
      />
      <rect x="9.5" y="14" width="2" height="3" rx="0.5" fill="#f2bf43" />
      <rect x="20.5" y="14" width="2" height="3" rx="0.5" fill="#f2bf43" />
      <path d="M4.5 27H27.5" stroke="#f2bf43" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Forja Rúnica (Bigorna & Faísca) para Ferramentas da Comunidade e Crafting.
 */
export function Poe2ForgeToolsIcon({ className = "h-5 w-5" }: Poe2IconProps) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`fg-amber-${uid}`} x1="5" y1="6" x2="27" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff1b8" />
          <stop offset="45%" stopColor="#f2bf43" />
          <stop offset="100%" stopColor="#fc7c00" />
        </linearGradient>
      </defs>
      <path
        d="M5 14H26.5C25.5 17.5 23 19.5 19.5 20V23.5L23 26.5H9L12.5 23.5V20C8.5 19.5 6 17.2 5 14Z"
        fill="#161526"
        stroke={`url(#fg-amber-${uid})`}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M16 4.5L18.2 9L16 11.8L13.8 9L16 4.5Z" fill={`url(#fg-amber-${uid})`} />
      <circle cx="11" cy="8.5" r="1" fill="#ffe58f" />
      <circle cx="21" cy="8.5" r="1" fill="#fc7c00" />
    </svg>
  );
}

/**
 * Selo Octogonal Carmesim para erros inesperados e acesso restrito.
 */
export function Poe2AlertCrestIcon({ className = "h-10 w-10" }: Poe2IconProps) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`al-red-${uid}`} x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fca5a5" />
          <stop offset="45%" stopColor="#e03e48" />
          <stop offset="100%" stopColor="#881322" />
        </linearGradient>
      </defs>
      <path
        d="M15.5 4H32.5L44 15.5V32.5L32.5 44H15.5L4 32.5V15.5L15.5 4Z"
        fill="#1a1220"
        stroke={`url(#al-red-${uid})`}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M17 8H31L40 17V31L31 40H17L8 31V17L17 8Z"
        stroke="#e03e48"
        strokeOpacity="0.35"
        strokeWidth="1.1"
      />
      <path
        d="M24 14.5L26 26.5H22L24 14.5Z"
        fill="#f87171"
      />
      <path
        d="M24 29.5L26.5 32.5L24 35.5L21.5 32.5L24 29.5Z"
        fill="#fca5a5"
      />
    </svg>
  );
}
