/**
 * Dados de exemplo para desenvolvimento local (npx prisma db seed).
 * Não rode em produção: cria livros e leitores fictícios.
 */
import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../src/generated/prisma/client";
import { buildSearchText, copyCode } from "../src/lib/text";

const url = (process.env.DATABASE_URL ?? "").replace(/^mysql:\/\//, "mariadb://");
const db = new PrismaClient({ adapter: new PrismaMariaDb(url) });

const SUBJECTS = [
  { name: "Codificação", rangeStart: 1, rangeEnd: 99, location: "Estante 1" },
  { name: "Estudos doutrinários", rangeStart: 100, rangeEnd: 299, location: "Estante 2" },
  { name: "Romances", rangeStart: 300, rangeEnd: 599, location: "Estantes 3 e 4" },
  { name: "Infantil", rangeStart: 600, rangeEnd: 699, location: "Estante baixa, perto da porta" },
];

const TITLES: [number, string, string, string, number][] = [
  [1, "O Livro dos Espíritos", "Allan Kardec", "Codificação", 3],
  [2, "O Livro dos Médiuns", "Allan Kardec", "Codificação", 2],
  [3, "O Evangelho Segundo o Espiritismo", "Allan Kardec", "Codificação", 4],
  [4, "O Céu e o Inferno", "Allan Kardec", "Codificação", 1],
  [5, "A Gênese", "Allan Kardec", "Codificação", 1],
  [120, "O Que é o Espiritismo", "Allan Kardec", "Estudos doutrinários", 2],
  [121, "Depois da Morte", "Léon Denis", "Estudos doutrinários", 1],
  [300, "Nosso Lar", "Chico Xavier (André Luiz)", "Romances", 3],
  [301, "Os Mensageiros", "Chico Xavier (André Luiz)", "Romances", 1],
  [302, "Há Dois Mil Anos", "Chico Xavier (Emmanuel)", "Romances", 2],
  [600, "O Pequeno Jardineiro", "Autor de exemplo", "Infantil", 1],
];

async function main() {
  const subjectIds = new Map<string, number>();
  for (const s of SUBJECTS) {
    const row = await db.subject.upsert({ where: { name: s.name }, create: s, update: s });
    subjectIds.set(s.name, row.id);
  }
  for (const [number, title, author, subject, copies] of TITLES) {
    const data = { number, title, author, subjectId: subjectIds.get(subject)!, searchText: buildSearchText([title, author, subject, number]) };
    const t = await db.title.upsert({ where: { number }, create: data, update: data });
    for (let suffix = 1; suffix <= copies; suffix++) {
      await db.copy.upsert({
        where: { titleId_suffix: { titleId: t.id, suffix } },
        create: { titleId: t.id, suffix, code: copyCode(number, suffix) },
        update: {},
      });
    }
  }
  const readers = [
    { cardNumber: 1, name: "Ana Souza", phone: "5511987654321" },
    { cardNumber: 2, name: "João Pereira", phone: "5511912345678" },
    { cardNumber: 3, name: "Maria Oliveira", phone: null },
  ];
  for (const r of readers) {
    const data = { ...r, searchText: buildSearchText([r.name, r.phone, `l${r.cardNumber}`, r.cardNumber]) };
    await db.reader.upsert({ where: { cardNumber: r.cardNumber }, create: data, update: data });
  }
  console.log("Dados de exemplo criados.");
}

main().finally(() => db.$disconnect());
