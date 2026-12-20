"use server";

import { redirect } from "next/navigation";
import { requireVolunteer } from "@/lib/auth";
import { db } from "@/lib/db";

function idsFrom(form: FormData): number[] {
  return String(form.get("ids") ?? "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0);
}

function backTo(form: FormData, fallback: string): never {
  const here = String(form.get("here") ?? "");
  const url = here.startsWith("/imprimir/") ? here : fallback;
  redirect(`${url}${url.includes("?") ? "&" : "?"}marcado=1`);
}

export async function markLabelsPrintedAction(form: FormData) {
  await requireVolunteer();
  const ids = idsFrom(form);
  if (ids.length) await db.copy.updateMany({ where: { id: { in: ids } }, data: { labelPrintedAt: new Date() } });
  backTo(form, "/imprimir/etiquetas");
}

export async function markCardsPrintedAction(form: FormData) {
  await requireVolunteer();
  const ids = idsFrom(form);
  if (ids.length) await db.reader.updateMany({ where: { id: { in: ids } }, data: { cardPrintedAt: new Date() } });
  backTo(form, "/imprimir/carteirinhas");
}
