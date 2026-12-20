"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/voluntario", label: "Painel", icon: "🏠", exact: true },
  { href: "/voluntario/emprestar", label: "Emprestar", icon: "📤" },
  { href: "/voluntario/devolver", label: "Devolver", icon: "📥" },
  { href: "/voluntario/acervo", label: "Acervo", icon: "📚" },
  { href: "/voluntario/mais", label: "Mais", icon: "☰" },
];

const MORE = ["/voluntario/leitores", "/voluntario/emprestimos", "/voluntario/assuntos", "/voluntario/etiquetas", "/voluntario/carteirinhas", "/voluntario/importar", "/voluntario/ajustes", "/voluntario/consultar"];

export function NavBar() {
  const path = usePathname();
  const isActive = (href: string, exact?: boolean) => {
    if (href === "/voluntario/mais") return path === href || MORE.some((m) => path.startsWith(m));
    if (href === "/voluntario/acervo") return path.startsWith(href) || path.startsWith("/voluntario/exemplar");
    return exact ? path === href : path.startsWith(href);
  };
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-10 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto grid max-w-3xl grid-cols-5">
        {ITEMS.map((item) => {
          const active = isActive(item.href, item.exact);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`flex flex-col items-center gap-0.5 py-2 text-xs font-medium no-underline ${
                  active ? "text-brand-700" : "text-stone-500"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <span className="text-xl leading-none" aria-hidden>
                  {item.icon}
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
