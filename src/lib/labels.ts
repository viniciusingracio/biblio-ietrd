/** Modelos de folha adesiva A4 (medidas em mm). */
export type SheetModel = {
  id: string;
  name: string;
  cols: number;
  rows: number;
  width: number;
  height: number;
  marginTop: number;
  marginLeft: number;
  gapX: number;
  gapY: number;
};

export const SHEET_MODELS: SheetModel[] = [
  {
    id: "a4-65",
    name: "A4, 65 etiquetas 38,1 × 21,2 mm (ex.: Pimaco A4351)",
    cols: 5,
    rows: 13,
    width: 38.1,
    height: 21.2,
    marginTop: 10.7,
    marginLeft: 4.7,
    gapX: 2.5,
    gapY: 0,
  },
  {
    id: "a4-33",
    name: "A4, 33 etiquetas 63,5 × 25,4 mm (ex.: Pimaco A4356)",
    cols: 3,
    rows: 11,
    width: 63.5,
    height: 25.4,
    marginTop: 8.8,
    marginLeft: 7.2,
    gapX: 2.5,
    gapY: 0,
  },
  {
    id: "a4-21",
    name: "A4, 21 etiquetas 63,5 × 38,1 mm (ex.: Pimaco A4360)",
    cols: 3,
    rows: 7,
    width: 63.5,
    height: 38.1,
    marginTop: 15.1,
    marginLeft: 7.2,
    gapX: 2.5,
    gapY: 0,
  },
  {
    id: "a4-10",
    name: "A4, 10 carteirinhas 85 × 54 mm (papel comum, para recortar)",
    cols: 2,
    rows: 5,
    width: 85,
    height: 54,
    marginTop: 13.5,
    marginLeft: 15,
    gapX: 10,
    gapY: 0,
  },
];

export function getSheetModel(id: string | undefined, fallback = "a4-65"): SheetModel {
  return SHEET_MODELS.find((m) => m.id === id) ?? SHEET_MODELS.find((m) => m.id === fallback)!;
}

/** Divide os itens em páginas, deixando `skip` posições vazias no início (folha já usada em parte). */
export function paginate<T>(items: T[], model: SheetModel, skip = 0): (T | null)[][] {
  const perPage = model.cols * model.rows;
  const cells: (T | null)[] = [...Array<null>(Math.max(0, Math.min(skip, perPage - 1))).fill(null), ...items];
  const pages: (T | null)[][] = [];
  for (let i = 0; i < cells.length; i += perPage) pages.push(cells.slice(i, i + perPage));
  return pages;
}

export function shortTitle(title: string, max: number): string {
  return title.length > max ? `${title.slice(0, max - 1).trimEnd()}…` : title;
}
