/** Busca do exemplar nas telas Emprestar e Devolver, contra o MariaDB de teste (ver circulation.test.ts). */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const TEST_URL = process.env.TEST_DATABASE_URL;

describe.skipIf(!TEST_URL)("busca de exemplar (MariaDB)", async () => {
  process.env.DATABASE_URL = TEST_URL;
  const { db } = await import("@/lib/db");
  const { findCopies } = await import("@/lib/copy-search");
  const { lendCopy } = await import("@/lib/circulation");
  const { ensureCopies, titleSearchText } = await import("@/lib/catalog");

  let ana: number;

  async function wipe() {
    await db.reservation.deleteMany();
    await db.loan.deleteMany();
    await db.copy.deleteMany();
    await db.title.deleteMany();
    await db.reader.deleteMany();
    await db.setting.deleteMany();
  }

  async function book(number: number, title: string, copies: number) {
    const input = { number, title, author: "Joanna" };
    const t = await db.title.create({ data: { ...input, searchText: await titleSearchText(db, input) } });
    await ensureCopies(db, t.id, number, copies);
  }

  const codes = (r: Awaited<ReturnType<typeof findCopies>>) => (r.kind === "choices" ? r.choices.map((c) => c.code) : r);

  beforeAll(wipe);
  afterAll(async () => {
    await wipe();
    await db.$disconnect();
  });
  beforeEach(async () => {
    await wipe();
    await book(2430, "O homem integral", 1);
    await book(243, "O homem novo", 2);
    await book(50, "Brasil 1500", 1);
    ana = (await db.reader.create({ data: { cardNumber: 1, name: "Ana", searchText: "ana" } })).id;
  });

  it("só o código completo ou o QR resolvem direto; número pede para conferir o título", async () => {
    expect(await findCopies("2430-1", "lend")).toEqual({ kind: "code", code: "2430-1" });
    expect(await findCopies("https://biblio.exemplo/c/2430-1", "lend")).toEqual({ kind: "code", code: "2430-1" });
    expect(codes(await findCopies(" 2430 ", "lend"))).toEqual(["2430-1"]);
    expect(codes(await findCopies("0050", "lend"))).toEqual(["0050-1"]);
  });

  it("número com vários exemplares pede para escolher, só entre os dele", async () => {
    await lendCopy({ code: "0243-1", readerId: ana, by: "teste" });
    const r = await findCopies("243", "lend");
    expect(codes(r)).toEqual(["0243-1", "0243-2"]);
    if (r.kind !== "choices") throw new Error();
    expect(r.choices.map((c) => c.selectable)).toEqual([false, true]);
    expect(r.choices[0].detail).toMatch(/Com Ana/);
  });

  it("parte do título sempre pede confirmação, mesmo com um só resultado", async () => {
    expect(codes(await findCopies("integral", "lend"))).toEqual(["2430-1"]);
    expect(codes(await findCopies("HOMEM", "lend"))).toEqual(["0243-1", "0243-2", "2430-1"]);
    expect(codes(await findCopies("integrau", "lend"))).toEqual(["2430-1"]);
  });

  it("número inexistente não vira outro livro, mas vale se estiver no título", async () => {
    expect(await findCopies("3024", "lend")).toEqual({ kind: "none", message: "Nenhum livro com o número 3024." });
    expect(await findCopies("24", "lend")).toMatchObject({ kind: "none" });
    expect(codes(await findCopies("1500", "lend"))).toEqual(["0050-1"]);
  });

  it("na devolução só aparecem exemplares emprestados", async () => {
    expect(await findCopies("243", "return")).toMatchObject({ kind: "none" });
    expect(await findCopies("homem", "return")).toMatchObject({ kind: "none" });
    await lendCopy({ code: "0243-2", readerId: ana, by: "teste" });
    expect(codes(await findCopies("243", "return"))).toEqual(["0243-2"]);
    const r = await findCopies("homem", "return");
    expect(codes(r)).toEqual(["0243-2"]);
    expect(r.kind === "choices" && r.choices[0].selectable).toBe(true);
  });

  it("carteirinha e QR de fora não são tratados como título", async () => {
    expect(await findCopies("L0001", "lend")).toMatchObject({ kind: "none", message: expect.stringMatching(/carteirinha/) });
    expect(await findCopies("https://exemplo.com/homem", "lend")).toMatchObject({ kind: "none" });
  });
});
