import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

/**
 * Checagem rápida: sem o cookie de sessão, manda para /entrar.
 * A validação completa (assinatura e versão do PIN) é feita em requireVolunteer().
 */
export function proxy(request: NextRequest) {
  if (!request.cookies.has(SESSION_COOKIE)) {
    const url = new URL("/entrar", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/voluntario/:path*", "/imprimir/:path*"],
};
