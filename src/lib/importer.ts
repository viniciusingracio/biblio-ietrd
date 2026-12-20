import Papa from "papaparse";
import { normalize } from "@/lib/text";

/** Uma linha da planilha do acervo, já validada. */
export type ImportRow = {
  line: number;
  number: number;
  title: string;
  author: string | null;
  subject: string | null;
  copies: number;
  isbn: string | null;
  location: string | null;
};

export type ParseResult = { rows: ImportRow[]; errors: string[] };

// Nomes de coluna aceitos (comparados sem acento e em minúsculas).
const COLUMNS: Record<keyof Omit<ImportRow, "line">, string[]> = {
  number: ["numero", "n", "no", "num", "codigo", "tombo"],
  title: ["titulo", "livro", "obra", "nome"],
  author: ["autor", "autores", "autor a", "espirito", "autor espiritual"],
  subject: ["assunto", "tema", "categoria", "secao"],
  copies: ["exemplares", "quantidade", "qtd", "qtde", "copias", "quant"],
  isbn: ["isbn"],
  location: ["localizacao", "local", "estante", "prateleira"],
};

function mapHeader(header: string[]): Partial<Record<keyof typeof COLUMNS, number>> {
  const map: Partial<Record<keyof typeof COLUMNS, number>> = {};
  header.forEach((h, i) => {
    const n = normalize(h);
    for (const [key, names] of Object.entries(COLUMNS) as [keyof typeof COLUMNS, string[]][]) {
      if (map[key] === undefined && names.includes(n)) map[key] = i;
    }
  });
  return map;
}

/**
 * Lê CSV (vírgula ou ponto e vírgula) ou texto colado de uma planilha (tabulação).
 * A primeira linha precisa ter os nomes das colunas: número, título, autor, assunto, exemplares.
 */
export function parseCatalog(text: string): ParseResult {
  const errors: string[] = [];
  const parsed = Papa.parse<string[]>(text.replace(/^\uFEFF/, "").trim(), { skipEmptyLines: "greedy" });
  const data = parsed.data;
  if (data.length < 2) return { rows: [], errors: ["A planilha precisa de uma linha de cabeçalho e pelo menos um livro."] };

  const cols = mapHeader(data[0]);
  if (cols.number === undefined || cols.title === undefined) {
    return { rows: [], errors: ["Não encontrei as colunas obrigatórias “número” e “título” no cabeçalho."] };
  }

  const cell = (row: string[], key: keyof typeof COLUMNS) => {
    const i = cols[key];
    const v = i === undefined ? "" : (row[i] ?? "").trim();
    return v === "" ? null : v;
  };

  const rows: ImportRow[] = [];
  const seen = new Map<number, number>();
  data.slice(1).forEach((row, idx) => {
    const line = idx + 2;
    const numRaw = cell(row, "number");
    const title = cell(row, "title");
    if (!numRaw && !title) return;
    const number = Number((numRaw ?? "").replace(/\D/g, ""));
    if (!numRaw || !Number.isInteger(number) || number <= 0) {
      errors.push(`Linha ${line}: número inválido (“${numRaw ?? ""}”).`);
      return;
    }
    if (!title) {
      errors.push(`Linha ${line}: livro ${number} sem título.`);
      return;
    }
    const copiesRaw = cell(row, "copies");
    const copies = copiesRaw ? Number(copiesRaw.replace(/\D/g, "")) : 1;
    if (!Number.isInteger(copies) || copies < 1 || copies > 99) {
      errors.push(`Linha ${line}: quantidade de exemplares inválida (“${copiesRaw}”).`);
      return;
    }
    if (seen.has(number)) {
      errors.push(`Linha ${line}: o número ${number} já apareceu na linha ${seen.get(number)}.`);
      return;
    }
    seen.set(number, line);
    rows.push({
      line,
      number,
      title: title.slice(0, 300),
      author: cell(row, "author")?.slice(0, 200) ?? null,
      subject: cell(row, "subject")?.slice(0, 120) ?? null,
      copies,
      isbn: cell(row, "isbn")?.replace(/[^\dXx]/g, "").slice(0, 20) || null,
      location: cell(row, "location")?.slice(0, 200) ?? null,
    });
  });
  return { rows, errors };
}
