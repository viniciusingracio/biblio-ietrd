import { db } from "@/lib/db";
import { fuzzyRank } from "@/lib/fuzzy";
import { buildSearchText, copyCode, normalize } from "@/lib/text";
import type { Prisma } from "@/generated/prisma/client";

export type TitleInput = {
  number: number;
  title: string;
  author?: string | null;
  subjectId?: number | null;
  isbn?: string | null;
  location?: string | null;
  coverUrl?: string | null;
  synopsis?: string | null;
};

type Tx = Prisma.TransactionClient | typeof db;

export async function titleSearchText(tx: Tx, input: TitleInput): Promise<string> {
  const subject = input.subjectId
    ? await tx.subject.findUnique({ where: { id: input.subjectId }, select: { name: true } })
    : null;
  return buildSearchText([input.title, input.author, subject?.name, input.number, input.isbn]);
}

/** Recalcula o texto de busca de todos os títulos de um assunto (após renomear o assunto). */
export async function refreshSubjectSearch(subjectId: number) {
  const titles = await db.title.findMany({ where: { subjectId } });
  for (const t of titles) {
    await db.title.update({
      where: { id: t.id },
      data: { searchText: await titleSearchText(db, t) },
    });
  }
}

/** Cria exemplares até o título ter `count` cópias (nunca remove). Devolve quantos criou. */
export async function ensureCopies(tx: Tx, titleId: number, number: number, count: number): Promise<number> {
  const existing = await tx.copy.findMany({ where: { titleId }, select: { suffix: true } });
  let created = 0;
  let next = existing.reduce((m, c) => Math.max(m, c.suffix), 0) + 1;
  for (let have = existing.length; have < count; have++, next++) {
    await tx.copy.create({ data: { titleId, suffix: next, code: copyCode(number, next) } });
    created++;
  }
  return created;
}

export async function addCopy(titleId: number) {
  const title = await db.title.findUniqueOrThrow({ where: { id: titleId } });
  const last = await db.copy.findFirst({ where: { titleId }, orderBy: { suffix: "desc" } });
  const suffix = (last?.suffix ?? 0) + 1;
  return db.copy.create({ data: { titleId, suffix, code: copyCode(title.number, suffix) } });
}

export type Availability = { total: number; available: number; nextDue: Date | null };

/** Disponibilidade por título. Exemplares extraviados não contam no total. */
export async function availabilityFor(titleIds: number[]): Promise<Map<number, Availability>> {
  const result = new Map<number, Availability>();
  if (!titleIds.length) return result;
  const copies = await db.copy.findMany({
    where: { titleId: { in: titleIds }, status: { not: "LOST" } },
    select: {
      titleId: true,
      status: true,
      loans: { where: { returnedAt: null }, select: { dueDate: true } },
    },
  });
  for (const id of titleIds) result.set(id, { total: 0, available: 0, nextDue: null });
  for (const c of copies) {
    const a = result.get(c.titleId)!;
    a.total++;
    if (c.status === "AVAILABLE") a.available++;
    for (const l of c.loans) if (!a.nextDue || l.dueDate < a.nextDue) a.nextDue = l.dueDate;
  }
  return result;
}

const titleListSelect = {
  id: true,
  number: true,
  title: true,
  author: true,
  location: true,
  searchText: true,
  subject: { select: { id: true, name: true, location: true } },
} satisfies Prisma.TitleSelect;

export type TitleListItem = Prisma.TitleGetPayload<{ select: typeof titleListSelect }>;

/**
 * Busca por título, autor, assunto, número ou ISBN, sem diferenciar acentos.
 * Se nada for encontrado, tenta de novo tolerando pequenos erros de digitação.
 */
export async function searchTitles(query: string, limit = 50): Promise<{ items: TitleListItem[]; fuzzy: boolean }> {
  const words = normalize(query).split(" ").filter(Boolean);
  if (!words.length) return { items: [], fuzzy: false };

  const exact = await db.title.findMany({
    where: { AND: words.map((w) => ({ searchText: { contains: w } })) },
    select: titleListSelect,
    orderBy: { number: "asc" },
    take: limit,
  });
  if (exact.length) return { items: exact, fuzzy: false };

  // O acervo tem poucos milhares de títulos: dá para comparar em memória.
  const all = await db.title.findMany({ select: titleListSelect });
  return { items: fuzzyRank(all, words, { limit }), fuzzy: true };
}

export async function listTitlesBySubject(subjectId: number) {
  return db.title.findMany({ where: { subjectId }, select: titleListSelect, orderBy: { number: "asc" } });
}

export async function nextFreeNumber(): Promise<number> {
  const last = await db.title.findFirst({ orderBy: { number: "desc" }, select: { number: true } });
  return (last?.number ?? 0) + 1;
}

export async function nextCardNumber(tx: Tx = db): Promise<number> {
  const last = await tx.reader.findFirst({ orderBy: { cardNumber: "desc" }, select: { cardNumber: true } });
  return (last?.cardNumber ?? 0) + 1;
}

export function readerSearchText(r: { name: string; phone?: string | null; cardNumber: number }) {
  return buildSearchText([r.name, r.phone?.replace(/\D/g, ""), `l${r.cardNumber}`, r.cardNumber]);
}

export async function searchReaders(query: string, limit = 30) {
  const words = normalize(query).split(" ").filter(Boolean);
  return db.reader.findMany({
    where: words.length ? { AND: words.map((w) => ({ searchText: { contains: w } })) } : {},
    orderBy: { name: "asc" },
    take: limit,
  });
}
