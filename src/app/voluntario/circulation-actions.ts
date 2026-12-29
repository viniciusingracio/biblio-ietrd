"use server";

import { requireVolunteer } from "@/lib/auth";
import { searchReaders } from "@/lib/catalog";
import { CirculationError, lendCopy, readerOverdueCount, returnCopy } from "@/lib/circulation";
import { findCopies, type CopyChoice } from "@/lib/copy-search";
import { db } from "@/lib/db";
import { formatDay, todayLocal } from "@/lib/dates";
import { reservationReadyLink } from "@/lib/messages";
import { getLibrarySettings } from "@/lib/settings";
import { parseScan, readerCode } from "@/lib/text";

export type ReaderSummary = {
  id: number;
  name: string;
  code: string;
  hasPhone: boolean;
  active: boolean;
  activeLoans: { code: string; title: string; due: string; overdue: boolean }[];
  overdue: number;
};

async function summarize(readerId: number): Promise<ReaderSummary | null> {
  const r = await db.reader.findUnique({
    where: { id: readerId },
    include: {
      loans: { where: { returnedAt: null }, include: { copy: { include: { title: true } } }, orderBy: { dueDate: "asc" } },
    },
  });
  if (!r) return null;
  const today = todayLocal();
  return {
    id: r.id,
    name: r.name,
    code: readerCode(r.cardNumber),
    hasPhone: !!r.phone,
    active: r.active,
    activeLoans: r.loans.map((l) => ({
      code: l.copy.code,
      title: l.copy.title.title,
      due: formatDay(l.dueDate),
      overdue: l.dueDate < today,
    })),
    overdue: await readerOverdueCount(r.id, today),
  };
}

export type FindReaderResult =
  | { kind: "one"; reader: ReaderSummary }
  | { kind: "many"; readers: { id: number; name: string; code: string }[] }
  | { kind: "none"; message: string };

/** Acha o leitor pela carteirinha lida (L0001) ou pelo nome digitado. */
export async function findReaderAction(text: string): Promise<FindReaderResult> {
  await requireVolunteer();
  const scan = parseScan(text);
  if (scan?.kind === "copy") return { kind: "none", message: "Esse é o QR de um livro. Leia primeiro a carteirinha do leitor." };
  if (scan?.kind === "reader") {
    const r = await db.reader.findUnique({ where: { cardNumber: scan.cardNumber } });
    if (!r) return { kind: "none", message: `Carteirinha ${readerCode(scan.cardNumber)} não encontrada.` };
    return { kind: "one", reader: (await summarize(r.id))! };
  }
  const found = await searchReaders(text, 10);
  if (!found.length) return { kind: "none", message: `Nenhum leitor encontrado para “${text}”.` };
  if (found.length === 1) return { kind: "one", reader: (await summarize(found[0].id))! };
  return { kind: "many", readers: found.map((r) => ({ id: r.id, name: r.name, code: readerCode(r.cardNumber) })) };
}

export async function readerSummaryAction(readerId: number): Promise<ReaderSummary | null> {
  await requireVolunteer();
  return summarize(readerId);
}

export type CirculationResult =
  | { ok: true; code: string; title: string; message: string; whatsapp?: string | null; holdFor?: string }
  | { ok: false; message: string };

/** Nada foi registrado ainda: o voluntário precisa escolher o exemplar. */
export type ChooseCopy = { ok: "choose"; message: string; choices: CopyChoice[] };

export async function lendAction(text: string, readerId: number): Promise<CirculationResult | ChooseCopy> {
  const v = await requireVolunteer();
  const found = await findCopies(text, "lend");
  if (found.kind === "none") return { ok: false, message: found.message };
  if (found.kind === "choices") return { ok: "choose", message: found.message, choices: found.choices };
  const { code } = found;
  try {
    const loan = await lendCopy({ code, readerId, by: v.device });
    return {
      ok: true,
      code,
      title: loan.copy.title.title,
      message: `Emprestado até ${formatDay(loan.dueDate, true)}.`,
    };
  } catch (e) {
    if (e instanceof CirculationError) return { ok: false, message: e.message };
    throw e;
  }
}

export async function returnAction(text: string): Promise<CirculationResult | ChooseCopy> {
  const v = await requireVolunteer();
  const found = await findCopies(text, "return");
  if (found.kind === "none") return { ok: false, message: found.message };
  if (found.kind === "choices") return { ok: "choose", message: found.message, choices: found.choices };
  const { code } = found;
  try {
    const { loan, copy, reservation } = await returnCopy({ code, by: v.device });
    const late = loan.dueDate < todayLocal();
    if (reservation) {
      const settings = await getLibrarySettings();
      return {
        ok: true,
        code,
        title: copy.title.title,
        message: `Devolvido por ${loan.reader.name}${late ? " (com atraso)" : ""}. Este título tem reserva: separe o exemplar.`,
        holdFor: reservation.reader.name,
        whatsapp: reservationReadyLink({ reader: reservation.reader, title: copy.title }, settings),
      };
    }
    return {
      ok: true,
      code,
      title: copy.title.title,
      message: `Devolvido por ${loan.reader.name}${late ? " (com atraso)" : ""}. Pode voltar para a estante.`,
    };
  } catch (e) {
    if (e instanceof CirculationError) return { ok: false, message: e.message };
    throw e;
  }
}

/** Id da ficha do livro com exatamente esse número, para a tela Consultar. */
export async function titleIdByNumberAction(number: number): Promise<number | null> {
  await requireVolunteer();
  const t = await db.title.findUnique({ where: { number }, select: { id: true } });
  return t?.id ?? null;
}
