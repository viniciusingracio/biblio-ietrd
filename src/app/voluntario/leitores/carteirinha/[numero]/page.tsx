import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";

export default async function ByCard({ params }: PageProps<"/voluntario/leitores/carteirinha/[numero]">) {
  const n = Number((await params).numero);
  const r = Number.isInteger(n) ? await db.reader.findUnique({ where: { cardNumber: n } }) : null;
  if (!r) notFound();
  redirect(`/voluntario/leitores/${r.id}`);
}
