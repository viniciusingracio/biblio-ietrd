import { describe, expect, it } from "vitest";
import { addDays, dueLabel, formatDay, todayLocal } from "@/lib/dates";
import { fuzzyRank, fuzzyScore } from "@/lib/fuzzy";
import { parseCatalog } from "@/lib/importer";
import { getSheetModel, paginate } from "@/lib/labels";
import { dueSituation } from "@/lib/messages";
import {
  buildSearchText,
  copyCode,
  fillTemplate,
  formatPhone,
  normalize,
  normalizePhone,
  parseScan,
  readerCode,
  whatsappLink,
} from "@/lib/text";

describe("textos e códigos", () => {
  it("normaliza acentos e pontuação", () => {
    expect(normalize("  Evangelho — Segundo o Espiritismo! ")).toBe("evangelho segundo o espiritismo");
    expect(normalize("Léon Dénis, Ação")).toBe("leon denis acao");
    expect(buildSearchText(["Nosso Lar", null, "André Luiz", 300])).toBe("nosso lar andre luiz 300");
  });

  it("gera códigos de exemplar e carteirinha", () => {
    expect(copyCode(123, 1)).toBe("0123-1");
    expect(copyCode(12345, 2)).toBe("12345-2");
    expect(readerCode(7)).toBe("L0007");
  });

  it("interpreta o que o leitor de QR leu", () => {
    expect(parseScan("0123-1")).toEqual({ kind: "copy", code: "0123-1" });
    expect(parseScan("123-2")).toEqual({ kind: "copy", code: "0123-2" });
    expect(parseScan("https://biblioteca.exemplo.tech/c/0042-3")).toEqual({ kind: "copy", code: "0042-3" });
    expect(parseScan("L0012")).toEqual({ kind: "reader", cardNumber: 12 });
    expect(parseScan("l5")).toEqual({ kind: "reader", cardNumber: 5 });
    expect(parseScan("Ana")).toBeNull();
    expect(parseScan("")).toBeNull();
  });

  it("trata telefones brasileiros", () => {
    expect(normalizePhone("(11) 98765-4321")).toBe("5511987654321");
    expect(normalizePhone("+55 11 98765-4321")).toBe("5511987654321");
    expect(normalizePhone("")).toBeNull();
    expect(formatPhone("5511987654321")).toBe("(11) 98765-4321");
    expect(whatsappLink("11987654321", "Olá, Ana!")).toBe("https://wa.me/5511987654321?text=Ol%C3%A1%2C%20Ana!");
    expect(whatsappLink(null, "x")).toBeNull();
  });

  it("preenche modelos de mensagem", () => {
    expect(fillTemplate("Olá, {nome}! {x}", { nome: "Ana" })).toBe("Olá, Ana! {x}");
  });
});

describe("datas", () => {
  it("usa o dia de São Paulo, não o de UTC", () => {
    // 01:30 UTC de 21/12 ainda é 20/12 em São Paulo (UTC-3).
    expect(todayLocal(new Date("2026-12-21T01:30:00Z")).toISOString()).toBe("2026-12-20T00:00:00.000Z");
  });

  it("descreve o vencimento", () => {
    const today = new Date("2026-12-20T00:00:00Z");
    expect(dueLabel(today, today)).toBe("vence hoje");
    expect(dueLabel(addDays(today, 1), today)).toBe("vence amanhã");
    expect(dueLabel(addDays(today, 15), today)).toBe("vence em 15 dias");
    expect(dueLabel(addDays(today, -3), today)).toBe("atrasado há 3 dias");
    expect(formatDay(addDays(today, 2))).toBe("22/12");
    expect(dueSituation(addDays(today, 2), today)).toBe("vence em 22/12");
    expect(dueSituation(addDays(today, -1), today)).toBe("venceu em 19/12");
  });
});

describe("busca tolerante", () => {
  const items = [
    { id: 1, searchText: "o evangelho segundo o espiritismo allan kardec codificacao 3" },
    { id: 2, searchText: "nosso lar chico xavier andre luiz romances 300" },
    { id: 3, searchText: "o livro dos espiritos allan kardec codificacao 1" },
  ];
  it("acha mesmo com erro de digitação", () => {
    expect(fuzzyRank(items, ["evangelio"]).map((i) => i.id)).toEqual([1]);
    expect(fuzzyRank(items, ["xavir"]).map((i) => i.id)).toEqual([2]);
    expect(fuzzyScore(["kardec"], items[0].searchText)).toBe(1);
  });
  it("não inventa resultado", () => {
    expect(fuzzyRank(items, ["matematica"])).toEqual([]);
  });
});

describe("importação de planilha", () => {
  it("lê CSV com ponto e vírgula e cabeçalho acentuado", () => {
    const csv = "número;título;autor;assunto;exemplares\n1;O Livro dos Espíritos;Allan Kardec;Codificação;3\n2;O Livro dos Médiuns;Allan Kardec;;";
    const { rows, errors } = parseCatalog(csv);
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ number: 1, title: "O Livro dos Espíritos", subject: "Codificação", copies: 3 });
    expect(rows[1]).toMatchObject({ number: 2, subject: null, copies: 1 });
  });

  it("lê linhas coladas de planilha (tabulação)", () => {
    const tsv = "Nº\tTítulo\tQtd\n0150\tNosso Lar\t2";
    const { rows } = parseCatalog(tsv);
    expect(rows[0]).toMatchObject({ number: 150, title: "Nosso Lar", copies: 2 });
  });

  it("aponta erros por linha", () => {
    const { rows, errors } = parseCatalog("numero,titulo\nabc,Livro\n5,\n6,Ok\n6,Repetido");
    expect(rows.map((r) => r.number)).toEqual([6]);
    expect(errors).toHaveLength(3);
    expect(errors[0]).toContain("Linha 2");
  });

  it("exige as colunas número e título", () => {
    expect(parseCatalog("autor,assunto\nx,y").errors[0]).toContain("número");
  });
});

describe("etiquetas", () => {
  it("pagina e pula etiquetas já usadas", () => {
    const model = getSheetModel("a4-21");
    const pages = paginate(Array.from({ length: 25 }, (_, i) => i), model, 3);
    expect(pages).toHaveLength(2);
    expect(pages[0].slice(0, 4)).toEqual([null, null, null, 0]);
    expect(pages[1]).toHaveLength(7);
  });
});
