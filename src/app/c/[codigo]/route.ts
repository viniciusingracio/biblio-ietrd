import { db } from "@/lib/db";
import { parseScan } from "@/lib/text";

/**
 * Destino do QR colado no livro (/c/0123-1).
 * Quem lê com a câmera comum cai na página pública do título.
 * O leitor de QR da área do voluntário reconhece o código direto, sem abrir esta rota.
 */
export async function GET(request: Request, ctx: RouteContext<"/c/[codigo]">) {
  const { codigo } = await ctx.params;
  const scan = parseScan(codigo);
  const base = new URL(request.url);
  if (scan?.kind === "copy") {
    const copy = await db.copy.findUnique({ where: { code: scan.code }, include: { title: true } });
    if (copy) return Response.redirect(new URL(`/livro/${copy.title.number}`, publicBase(base)), 302);
  }
  return Response.redirect(new URL("/", publicBase(base)), 302);
}

/** Atrás do Nginx, request.url pode vir com o endereço interno; preferimos APP_URL. */
function publicBase(fallback: URL): string {
  return process.env.APP_URL ?? fallback.origin;
}
