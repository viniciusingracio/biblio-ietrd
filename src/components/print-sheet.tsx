import type { ReactNode } from "react";
import type { SheetModel } from "@/lib/labels";
import { paginate } from "@/lib/labels";
import { PrintToolbar } from "./print-toolbar";

/**
 * Folhas A4 com a grade exata do papel adesivo, em milímetros.
 * Na tela aparece como uma prévia; na impressão, sai em tamanho real.
 */
export function PrintSheet<T>({
  items,
  model,
  skip = 0,
  render,
  toolbar,
}: {
  items: T[];
  model: SheetModel;
  skip?: number;
  render: (item: T) => ReactNode;
  toolbar: ReactNode;
}) {
  const pages = paginate(items, model, skip);
  return (
    <>
      <style>{`@page { size: A4; margin: 0; } @media print { body { margin: 0; } }`}</style>
      <div className="no-print sticky top-0 z-10 border-b border-stone-300 bg-white p-3 shadow-sm">{toolbar}</div>
      <div className="flex flex-col items-center gap-6 py-6 print:block print:p-0">
        {pages.map((cells, p) => (
          <section
            key={p}
            className="relative bg-white shadow-lg print:shadow-none"
            style={{ width: "210mm", height: "297mm", breakAfter: "page", overflow: "hidden" }}
          >
            {cells.map((item, i) => {
              const col = i % model.cols;
              const row = Math.floor(i / model.cols);
              return (
                <div
                  key={i}
                  className="absolute overflow-hidden"
                  style={{
                    left: `${model.marginLeft + col * (model.width + model.gapX)}mm`,
                    top: `${model.marginTop + row * (model.height + model.gapY)}mm`,
                    width: `${model.width}mm`,
                    height: `${model.height}mm`,
                  }}
                >
                  {item !== null && render(item)}
                </div>
              );
            })}
          </section>
        ))}
      </div>
    </>
  );
}

export { PrintToolbar };
