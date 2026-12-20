import { getVolunteer } from "@/lib/auth";
import { db } from "@/lib/db";
import { reservationReadyLink } from "@/lib/messages";
import { getLibrarySettings } from "@/lib/settings";

/** Abre o WhatsApp avisando o leitor que o livro reservado está separado. */
export async function GET(request: Request, ctx: RouteContext<"/voluntario/avisar-reserva/[id]">) {
  if (!(await getVolunteer())) return Response.redirect(new URL("/entrar", request.url), 302);
  const id = Number((await ctx.params).id);
  const r = Number.isInteger(id)
    ? await db.reservation.findUnique({ where: { id }, include: { reader: true, title: true } })
    : null;
  if (!r) return new Response("Reserva não encontrada", { status: 404 });
  const link = reservationReadyLink(r, await getLibrarySettings());
  if (!link) return new Response("Leitor sem WhatsApp cadastrado", { status: 400 });
  return Response.redirect(link, 302);
}
