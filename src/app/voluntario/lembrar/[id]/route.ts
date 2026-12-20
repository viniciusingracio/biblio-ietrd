import { getVolunteer } from "@/lib/auth";
import { markReminded } from "@/lib/circulation";
import { db } from "@/lib/db";
import { reminderLink } from "@/lib/messages";
import { getLibrarySettings } from "@/lib/settings";

/** Registra que o lembrete foi aberto e manda para o WhatsApp com a mensagem pronta. */
export async function GET(request: Request, ctx: RouteContext<"/voluntario/lembrar/[id]">) {
  if (!(await getVolunteer())) return Response.redirect(new URL("/entrar", request.url), 302);
  const id = Number((await ctx.params).id);
  const loan = Number.isInteger(id)
    ? await db.loan.findUnique({ where: { id }, include: { reader: true, copy: { include: { title: true } } } })
    : null;
  if (!loan) return new Response("Empréstimo não encontrado", { status: 404 });
  const link = reminderLink(loan, await getLibrarySettings());
  if (!link) return new Response("Leitor sem WhatsApp cadastrado", { status: 400 });
  await markReminded(loan.id);
  return Response.redirect(link, 302);
}
