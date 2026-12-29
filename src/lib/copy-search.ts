import { formatDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { fuzzyRank } from "@/lib/fuzzy";
import { normalize, parseScan } from "@/lib/text";
import type { CopyStatus, Prisma } from "@/generated/prisma/client";

/** Um exemplar que o voluntário pode escolher quando não digitou o código completo. */
export type CopyChoice = {
  code: string;
  title: string;
  author: string | null;
  status: CopyStatus;
  /** Falso quando o exemplar não pode sair (emprestado, em reparo ou extraviado). */
  selectable: boolean;
  /** Com quem está, até quando, ou para quem está separado. */
  detail: string | null;
};

export type CopySearch =
  | { kind: "code"; code: string }
  | { kind: "choices"; message: string; choices: CopyChoice[] }
  | { kind: "none"; message: string };

const LIMIT = 20;

/**
 * Descobre de qual exemplar o voluntário está falando.
 * Só o QR ou o código completo (0123-1) resolvem direto. Número sozinho ou parte do título/autor
 * devolvem uma lista para tocar: um número trocado (3024 por 2430) quase sempre é outro livro do
 * acervo, então o voluntário confere o título antes de registrar.
 * Na devolução ("return") só entram exemplares que estão emprestados.
 */
export async function findCopies(text: string, mode: "lend" | "return"): Promise<CopySearch> {
  const raw = text.trim();
  const scan = parseScan(raw);
  if (scan?.kind === "copy") return { kind: "code", code: scan.code };
  if (scan?.kind === "reader") {
    return { kind: "none", message: `“${raw}” é uma carteirinha de leitor. Leia o QR do livro.` };
  }
  if (raw.includes("://")) return { kind: "none", message: "Esse QR não é de um livro da biblioteca." };

  const words = normalize(raw).split(" ").filter(Boolean);
  if (!words.length) return { kind: "none", message: "Digite o número ou parte do título." };

  const onLoan: Prisma.CopyWhereInput = mode === "return" ? { loans: { some: { returnedAt: null } } } : {};

  const isNumber = /^\d{1,6}$/.test(raw);
  if (isNumber) {
    const title = await db.title.findUnique({
      where: { number: Number(raw) },
      select: { id: true, title: true, _count: { select: { copies: true } } },
    });
    if (title) {
      const choices = await loadChoices({ titleId: title.id, ...onLoan }, mode);
      if (choices.length) {
        return {
          kind: "choices",
          message: choices.length > 1 ? "Qual exemplar? Confira a etiqueta do livro." : "Confira o título e toque no livro:",
          choices,
        };
      }
      return {
        kind: "none",
        message: title._count.copies
          ? `Nenhum exemplar de “${title.title}” está emprestado.`
          : `“${title.title}” não tem exemplares cadastrados.`,
      };
    }
  }

  // Um número que não existe só vale como texto se estiver no título (não em outro número ou ISBN).
  const titleWhere: Prisma.TitleWhereInput = isNumber
    ? { title: { contains: raw } }
    : { AND: words.map((w) => ({ searchText: { contains: w } })) };
  const choices = await loadChoices({ title: titleWhere, ...onLoan }, mode);
  if (choices.length) {
    return {
      kind: "choices",
      message:
        choices.length > LIMIT
          ? `Mostrando os primeiros ${LIMIT}. Digite mais uma palavra para reduzir a lista.`
          : "Toque no livro certo:",
      choices: choices.slice(0, LIMIT),
    };
  }

  if (!isNumber) {
    const titles = await db.title.findMany({
      where: { copies: { some: onLoan } },
      select: { id: true, searchText: true },
    });
    const ids = fuzzyRank(titles, words, { limit: 5 }).map((t) => t.id);
    const similar = ids.length ? await loadChoices({ titleId: { in: ids }, ...onLoan }, mode) : [];
    if (similar.length) {
      return { kind: "choices", message: `Nada exato para “${raw}”. Parecidos:`, choices: similar.slice(0, LIMIT) };
    }
  }

  const what = mode === "return" ? "Nenhum livro emprestado" : "Nenhum livro";
  return { kind: "none", message: isNumber ? `${what} com o número ${raw}.` : `${what} encontrado para “${raw}”.` };
}

async function loadChoices(where: Prisma.CopyWhereInput, mode: "lend" | "return"): Promise<CopyChoice[]> {
  const copies = await db.copy.findMany({
    where,
    orderBy: [{ title: { number: "asc" } }, { suffix: "asc" }],
    take: LIMIT + 1,
    include: {
      title: { select: { title: true, author: true } },
      loans: { where: { returnedAt: null }, include: { reader: { select: { name: true } } } },
      heldFor: { where: { status: "READY" }, include: { reader: { select: { name: true } } } },
    },
  });
  return copies.map((c) => {
    const loan = c.loans[0];
    const hold = c.heldFor[0];
    return {
      code: c.code,
      title: c.title.title,
      author: c.title.author,
      status: c.status,
      selectable: mode === "return" || c.status === "AVAILABLE" || c.status === "RESERVED",
      detail: loan
        ? `Com ${loan.reader.name} até ${formatDay(loan.dueDate)}`
        : hold
          ? `Separado para ${hold.reader.name}`
          : null,
    };
  });
}
