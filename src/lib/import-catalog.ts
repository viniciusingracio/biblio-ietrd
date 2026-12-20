import { ensureCopies, titleSearchText } from "@/lib/catalog";
import { db } from "@/lib/db";
import type { ImportRow } from "@/lib/importer";

export type ImportSummary = {
  newTitles: number;
  updatedTitles: number;
  newCopies: number;
  newSubjects: string[];
};

/**
 * Grava as linhas da planilha. Cria ou atualiza o título pelo número,
 * cria os assuntos que faltarem e completa os exemplares (nunca apaga nada).
 * Com dryRun, só calcula o que seria feito.
 */
export async function importCatalog(rows: ImportRow[], dryRun: boolean): Promise<ImportSummary> {
  const summary: ImportSummary = { newTitles: 0, updatedTitles: 0, newCopies: 0, newSubjects: [] };

  const subjects = new Map((await db.subject.findMany()).map((s) => [s.name.toLowerCase(), s.id]));
  const existing = new Map(
    (
      await db.title.findMany({
        where: { number: { in: rows.map((r) => r.number) } },
        select: { id: true, number: true, _count: { select: { copies: true } } },
      })
    ).map((t) => [t.number, t]),
  );

  for (const r of rows) {
    if (r.subject && !subjects.has(r.subject.toLowerCase()) && !summary.newSubjects.includes(r.subject)) {
      summary.newSubjects.push(r.subject);
    }
    const t = existing.get(r.number);
    if (t) {
      summary.updatedTitles++;
      summary.newCopies += Math.max(0, r.copies - t._count.copies);
    } else {
      summary.newTitles++;
      summary.newCopies += r.copies;
    }
  }
  if (dryRun) return summary;

  for (const name of summary.newSubjects) {
    const s = await db.subject.create({ data: { name } });
    subjects.set(name.toLowerCase(), s.id);
  }

  // Grava em blocos para não segurar uma transação enorme.
  const CHUNK = 100;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK);
    await db.$transaction(
      async (tx) => {
        for (const r of chunk) {
          const data = {
            number: r.number,
            title: r.title,
            author: r.author,
            subjectId: r.subject ? (subjects.get(r.subject.toLowerCase()) ?? null) : null,
            isbn: r.isbn,
            location: r.location,
          };
          const searchText = await titleSearchText(tx, data);
          const t = await tx.title.upsert({
            where: { number: r.number },
            create: { ...data, searchText },
            update: { ...data, searchText },
          });
          await ensureCopies(tx, t.id, t.number, r.copies);
        }
      },
      { timeout: 60_000 },
    );
  }
  return summary;
}
