/**
 * Regras de empréstimo, devolução, renovação e reserva, contra um MariaDB de teste.
 * Rode com TEST_DATABASE_URL apontando para um banco vazio e migrado
 * (ex.: DATABASE_URL=... npx prisma migrate deploy). Sem essa variável, os testes são pulados.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const TEST_URL = process.env.TEST_DATABASE_URL;

describe.skipIf(!TEST_URL)("circulação (MariaDB)", async () => {
  process.env.DATABASE_URL = TEST_URL;
  const { db } = await import("@/lib/db");
  const c = await import("@/lib/circulation");
  const { ensureCopies } = await import("@/lib/catalog");
  const { addDays, todayLocal } = await import("@/lib/dates");

  let titleId: number;
  let ana: number;
  let joao: number;

  async function wipe() {
    await db.reservation.deleteMany();
    await db.loan.deleteMany();
    await db.copy.deleteMany();
    await db.title.deleteMany();
    await db.reader.deleteMany();
    await db.setting.deleteMany();
  }

  beforeAll(wipe);
  afterAll(async () => {
    await wipe();
    await db.$disconnect();
  });

  beforeEach(async () => {
    await wipe();
    const t = await db.title.create({ data: { number: 3, title: "O Evangelho Segundo o Espiritismo", searchText: "evangelho" } });
    titleId = t.id;
    await ensureCopies(db, t.id, t.number, 2);
    ana = (await db.reader.create({ data: { cardNumber: 1, name: "Ana", phone: "5511987654321", searchText: "ana" } })).id;
    joao = (await db.reader.create({ data: { cardNumber: 2, name: "João", searchText: "joao" } })).id;
  });

  it("empresta por 15 dias e marca o exemplar", async () => {
    const loan = await c.lendCopy({ code: "0003-1", readerId: ana, by: "teste" });
    expect(loan.dueDate.toISOString()).toBe(addDays(todayLocal(), 15).toISOString());
    expect((await db.copy.findUnique({ where: { code: "0003-1" } }))?.status).toBe("LOANED");
    await expect(c.lendCopy({ code: "0003-1", readerId: joao, by: "teste" })).rejects.toThrow(/já está emprestado/);
  });

  it("devolve e libera o exemplar", async () => {
    await c.lendCopy({ code: "0003-1", readerId: ana, by: "teste" });
    const r = await c.returnCopy({ code: "0003-1", by: "teste" });
    expect(r.reservation).toBeNull();
    expect(r.loan.returnedBy).toBe("teste");
    expect((await db.copy.findUnique({ where: { code: "0003-1" } }))?.status).toBe("AVAILABLE");
    await expect(c.returnCopy({ code: "0003-1", by: "teste" })).rejects.toThrow(/não está emprestado/);
  });

  it("renova até o limite e soma ao vencimento", async () => {
    const loan = await c.lendCopy({ code: "0003-1", readerId: ana, by: "teste" });
    const r1 = await c.renewLoan({ loanId: loan.id });
    expect(r1.dueDate.toISOString()).toBe(addDays(loan.dueDate, 15).toISOString());
    await c.renewLoan({ loanId: loan.id });
    await expect(c.renewLoan({ loanId: loan.id })).rejects.toThrow(/Limite de 2/);
  });

  it("reserva: separa o exemplar na devolução e só empresta para quem reservou", async () => {
    await c.lendCopy({ code: "0003-1", readerId: ana, by: "teste" });
    await c.lendCopy({ code: "0003-2", readerId: ana, by: "teste" });
    await c.reserveTitle({ titleId, readerId: joao, by: "teste" });
    await expect(c.reserveTitle({ titleId, readerId: joao, by: "teste" })).rejects.toThrow(/já tem uma reserva/);

    // Com alguém na fila, não renova.
    const loan = await db.loan.findFirstOrThrow({ where: { copy: { code: "0003-1" } } });
    await expect(c.renewLoan({ loanId: loan.id })).rejects.toThrow(/esperando/);

    const r = await c.returnCopy({ code: "0003-1", by: "teste" });
    expect(r.reservation?.reader.name).toBe("João");
    expect((await db.copy.findUnique({ where: { code: "0003-1" } }))?.status).toBe("RESERVED");

    await expect(c.lendCopy({ code: "0003-1", readerId: ana, by: "teste" })).rejects.toThrow(/separado para João/);
    await c.lendCopy({ code: "0003-1", readerId: joao, by: "teste" });
    const res = await db.reservation.findFirstOrThrow({ where: { readerId: joao } });
    expect(res.status).toBe("FULFILLED");
  });

  it("cancelar uma reserva separada passa o exemplar para o próximo da fila", async () => {
    const maria = (await db.reader.create({ data: { cardNumber: 3, name: "Maria", searchText: "maria" } })).id;
    await c.lendCopy({ code: "0003-1", readerId: ana, by: "teste" });
    await c.lendCopy({ code: "0003-2", readerId: ana, by: "teste" });
    const first = await c.reserveTitle({ titleId, readerId: joao, by: "teste" });
    await c.reserveTitle({ titleId, readerId: maria, by: "teste" });
    await c.returnCopy({ code: "0003-1", by: "teste" });
    const passed = await c.cancelReservation(first.id);
    expect(passed?.reader.name).toBe("Maria");
  });

  it("conta atrasos do leitor", async () => {
    const loan = await c.lendCopy({ code: "0003-1", readerId: ana, by: "teste" });
    await db.loan.update({ where: { id: loan.id }, data: { dueDate: addDays(todayLocal(), -2) } });
    expect(await c.readerOverdueCount(ana)).toBe(1);
  });

  it("não muda a situação de exemplar emprestado", async () => {
    await c.lendCopy({ code: "0003-1", readerId: ana, by: "teste" });
    const copy = await db.copy.findUniqueOrThrow({ where: { code: "0003-1" } });
    await expect(c.setCopyStatus(copy.id, "LOST")).rejects.toThrow(/devolução/);
  });
});
