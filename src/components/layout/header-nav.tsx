"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface NavItem {
  href: string;
  label: string;
}

interface HeaderNavProps {
  items: readonly NavItem[];
  variant: "desktop" | "mobile";
}

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function HeaderNav({ items, variant }: HeaderNavProps) {
  const pathname = usePathname() ?? "/";

  if (variant === "mobile") {
    return (
      <nav
        className="flex items-center gap-1 overflow-x-auto border-t border-white/5 bg-[#1b1b2b] px-4 py-1.5 xl:hidden"
        aria-label="Navegação secundária"
      >
        {items.map((item) => {
          const isActive = isRouteActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`shrink-0 whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium transition ${
                isActive
                  ? "bg-[#363647] text-white ring-1 ring-white/10 hover:bg-[#434358]"
                  : "text-[#ceced6] hover:bg-[#363647]/70 hover:text-white"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav
      className="hidden items-center gap-0.5 xl:flex"
      aria-label="Navegação principal"
    >
      {items.map((item) => {
        const isActive = isRouteActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-medium transition 2xl:px-3 2xl:text-sm ${
              isActive
                ? "bg-[#363647] text-white ring-1 ring-white/10 hover:bg-[#434358]"
                : "text-[#ceced6] hover:bg-[#363647]/70 hover:text-white"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
