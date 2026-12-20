import { PrintSheet, PrintToolbar } from "@/components/print-sheet";
import { first } from "@/components/ui";
import { db } from "@/lib/db";
import { getSheetModel, shortTitle } from "@/lib/labels";
import { appUrl, qrSvg } from "@/lib/qr";
import { markLabelsPrintedAction } from "../actions";
import type { Prisma } from "@/generated/prisma/client";

export default async function PrintLabels({ searchParams }: PageProps<"/imprimir/etiquetas">) {
  const sp = await searchParams;
  const model = getSheetModel(first(sp.modelo));
  const skip = Math.max(0, Number(first(sp.pular)) || 0);
  const filtro = first(sp.filtro);

  const where: Prisma.CopyWhereInput = { status: { not: "LOST" } };
  const livro = Number(first(sp.livro));
  const assunto = Number(first(sp.assunto) || NaN);
  if (Number.isInteger(livro) && livro > 0) where.titleId = livro;
  else if ((filtro === "assunto" || !filtro) && Number.isInteger(assunto)) where.title = { subjectId: assunto };
  else if (filtro === "faixa") {
    const de = Number(first(sp.de)) || 0;
    const ate = Number(first(sp.ate)) || Number.MAX_SAFE_INTEGER;
    where.title = { number: { gte: de, lte: ate } };
  } else where.labelPrintedAt = null;

  const copies = await db.copy.findMany({
    where,
    include: { title: { select: { title: true, number: true } } },
    orderBy: [{ title: { number: "asc" } }, { suffix: "asc" }],
    take: 1000,
  });
  const base = appUrl();
  const labels = await Promise.all(
    copies.map(async (c) => ({ id: c.id, code: c.code, title: c.title.title, svg: await qrSvg(`${base}/c/${c.code}`) })),
  );

  const qrSize = Math.min(model.height - 3, model.width * 0.45);
  const titleMax = Math.round((model.width - qrSize) * (model.height > 30 ? 1.6 : 1.1));
  const here = `/imprimir/etiquetas?${new URLSearchParams(
    Object.entries(sp).flatMap(([k, v]) => (k === "marcado" || v === undefined ? [] : [[k, first(v) ?? ""]])),
  )}`;

  return (
    <PrintSheet
      items={labels}
      model={model}
      skip={skip}
      toolbar={
        <PrintToolbar
          count={labels.length}
          noun={labels.length === 1 ? "etiqueta" : "etiquetas"}
          backHref="/voluntario/etiquetas"
          markAction={markLabelsPrintedAction}
          ids={labels.map((l) => l.id)}
          marked={first(sp.marcado) === "1"}
          here={here}
        />
      }
      render={(l) => (
        <div className="flex h-full items-center gap-[1.5mm] px-[1.5mm] text-black">
          <div
            className="shrink-0 [&>svg]:h-full [&>svg]:w-full"
            style={{ width: `${qrSize}mm`, height: `${qrSize}mm` }}
            dangerouslySetInnerHTML={{ __html: l.svg }}
          />
          <div className="min-w-0 leading-tight">
            <p className="font-mono font-bold" style={{ fontSize: model.height > 30 ? "13pt" : "9pt" }}>
              {l.code}
            </p>
            <p style={{ fontSize: model.height > 30 ? "8pt" : "5.5pt" }}>{shortTitle(l.title, titleMax)}</p>
          </div>
        </div>
      )}
    />
  );
}
