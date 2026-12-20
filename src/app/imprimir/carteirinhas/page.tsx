import { PrintSheet, PrintToolbar } from "@/components/print-sheet";
import { first } from "@/components/ui";
import { db } from "@/lib/db";
import { getSheetModel } from "@/lib/labels";
import { qrSvg } from "@/lib/qr";
import { getLibrarySettings } from "@/lib/settings";
import { readerCode } from "@/lib/text";
import { markCardsPrintedAction } from "../actions";
import type { Prisma } from "@/generated/prisma/client";

export default async function PrintCards({ searchParams }: PageProps<"/imprimir/carteirinhas">) {
  const sp = await searchParams;
  const model = getSheetModel("a4-10");
  const leitor = Number(first(sp.leitor));
  const where: Prisma.ReaderWhereInput = { active: true };
  if (Number.isInteger(leitor) && leitor > 0) where.id = leitor;
  else if (first(sp.filtro) !== "todos") where.cardPrintedAt = null;

  const [readers, settings] = await Promise.all([
    db.reader.findMany({ where, orderBy: { cardNumber: "asc" }, take: 500 }),
    getLibrarySettings(),
  ]);
  const cards = await Promise.all(
    readers.map(async (r) => {
      const code = readerCode(r.cardNumber);
      return { id: r.id, name: r.name, code, svg: await qrSvg(code) };
    }),
  );
  const here = `/imprimir/carteirinhas?${new URLSearchParams(
    Object.entries(sp).flatMap(([k, v]) => (k === "marcado" || v === undefined ? [] : [[k, first(v) ?? ""]])),
  )}`;

  return (
    <PrintSheet
      items={cards}
      model={model}
      toolbar={
        <PrintToolbar
          count={cards.length}
          noun={cards.length === 1 ? "carteirinha" : "carteirinhas"}
          backHref={Number.isInteger(leitor) && leitor > 0 ? `/voluntario/leitores/${leitor}` : "/voluntario/carteirinhas"}
          markAction={markCardsPrintedAction}
          ids={cards.map((c) => c.id)}
          marked={first(sp.marcado) === "1"}
          here={here}
        />
      }
      render={(c) => (
        <div className="flex h-full flex-col justify-between rounded-[3mm] border border-dashed border-stone-400 p-[4mm] text-black">
          <p className="text-[9pt] font-bold tracking-wide text-[#1f5a64] uppercase">{settings.libraryName}</p>
          <div className="flex items-end justify-between gap-[3mm]">
            <div className="min-w-0">
              <p className="text-[7pt] text-stone-600">Carteirinha do leitor</p>
              <p className="text-[12pt] leading-tight font-semibold">{c.name}</p>
              <p className="mt-[1mm] font-mono text-[14pt] font-bold">{c.code}</p>
            </div>
            <div className="size-[26mm] shrink-0 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: c.svg }} />
          </div>
        </div>
      )}
    />
  );
}
