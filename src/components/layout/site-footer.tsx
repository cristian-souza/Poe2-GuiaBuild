import Link from "next/link";
import { ExternalLink, Flame } from "lucide-react";
import { OFFICIAL_COMMUNITY_LINKS } from "@/data/poe2-catalog";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-white/10 bg-[#1b1b2b]">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2 font-display text-base font-bold text-white">
            <Flame className="h-5 w-5 text-[#f2bf43]" />
            <span>
              PoE2 <span className="text-[#f2bf43]">GuiaBuild</span>
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#a9a9b8]">
            Hub brasileiro de builds, árvores de passivas interativas, gemas e
            equipamentos para Path of Exile 2 — com nomes oficiais em inglês
            lado a lado para facilitar suas buscas no Trade.
          </p>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-white">
            Builds & Meta
          </h3>
          <ul className="space-y-2 text-sm text-[#a9a9b8]">
            <li>
              <Link href="/builds" className="hover:text-[#f2bf43]">
                Catálogo de Builds
              </Link>
            </li>
            <li>
              <Link href="/build-planner" className="hover:text-[#f2bf43]">
                Planejador de Builds
              </Link>
            </li>
            <li>
              <Link href="/starter-builds" className="hover:text-[#f2bf43]">
                Builds Iniciantes 1.0
              </Link>
            </li>
            <li>
              <Link href="/tier-list" className="hover:text-[#f2bf43]">
                Ranking Atual
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-white">
            Ferramentas & Dados
          </h3>
          <ul className="space-y-2 text-sm text-[#a9a9b8]">
            <li>
              <Link href="/database" className="hover:text-[#f2bf43]">
                Catálogo de Itens Únicos & Gemas
              </Link>
            </li>
            <li>
              <Link href="/castles" className="hover:text-[#f2bf43]">
                Castelos Endgame (Atlas)
              </Link>
            </li>
            <li>
              <Link href="/ferramentas" className="hover:text-[#f2bf43]">
                Glossário & Ferramentas
              </Link>
            </li>
            <li>
              <Link href="/perfil" prefetch={false} className="hover:text-[#f2bf43]">
                Meu Perfil (Minhas Builds)
              </Link>
            </li>
            <li>
              <Link href="/builds?tag=SSF" className="hover:text-[#f2bf43]">
                Builds SSF / Hardcore
              </Link>
            </li>
            <li>
              <Link href="/builds?tag=Bossing" className="hover:text-[#f2bf43]">
                Especialistas em Chefes
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-white">
            Comunidade Oficial PoE 2 (BR)
          </h3>
          <ul className="mb-3 space-y-2 text-xs text-[#a9a9b8]">
            <li>
              <a
                href={OFFICIAL_COMMUNITY_LINKS.patch101PostBr}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#f2bf43]"
              >
                Notas do Patch 1.0.1 (Oficial BR)
                <ExternalLink className="h-3 w-3" />
              </a>
            </li>
            <li>
              <a
                href={OFFICIAL_COMMUNITY_LINKS.patchNotesBr}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#f2bf43]"
              >
                Histórico de Patch Notes (BR)
                <ExternalLink className="h-3 w-3" />
              </a>
            </li>
            <li>
              <a
                href={OFFICIAL_COMMUNITY_LINKS.poe2db101Pt}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#f2bf43]"
              >
                PoE2DB Versão 1.0.1 (PT-BR)
                <ExternalLink className="h-3 w-3" />
              </a>
            </li>
          </ul>
          <p className="text-[11px] leading-relaxed text-[#a9a9b8]">
            Fan-site independente para a comunidade brasileira de Path of Exile
            2, não afiliado à Grinding Gear Games.
          </p>
        </div>
      </div>

      <div className="border-t border-white/5 py-4 text-center text-xs text-[#a9a9b8]">
        © {new Date().getFullYear()} PoE2 GuiaBuild — Construído para a comunidade ARPG do Brasil.
      </div>
    </footer>
  );
}
