import { db } from "@/lib/db";

export const DEFAULTS = {
  libraryName: "Biblioteca do IETRD",
  loanDays: "15",
  maxRenewals: "2",
  reminderTemplate:
    "Olá, {nome}! Aqui é da {biblioteca}. O livro {titulo} {situacao}. Se precisar de mais tempo, é só responder que renovamos.",
  reservationTemplate:
    "Olá, {nome}! Aqui é da {biblioteca}. O livro {titulo} que você reservou já está separado para você. Pode retirar quando quiser.",
} as const;

export type SettingKey = keyof typeof DEFAULTS | "pinHash" | "pinVersion";

export async function getSetting(key: SettingKey): Promise<string | null> {
  const row = await db.setting.findUnique({ where: { key } });
  if (row) return row.value;
  return key in DEFAULTS ? DEFAULTS[key as keyof typeof DEFAULTS] : null;
}

export async function setSetting(key: SettingKey, value: string) {
  await db.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
}

export async function getLibrarySettings() {
  const rows = await db.setting.findMany({ where: { key: { in: Object.keys(DEFAULTS) } } });
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const get = (k: keyof typeof DEFAULTS) => map[k] ?? DEFAULTS[k];
  const loanDays = Number(get("loanDays"));
  const maxRenewals = Number(get("maxRenewals"));
  return {
    libraryName: get("libraryName"),
    loanDays: Number.isFinite(loanDays) && loanDays >= 1 ? loanDays : 15,
    maxRenewals: Number.isFinite(maxRenewals) && maxRenewals >= 0 ? maxRenewals : 2,
    reminderTemplate: get("reminderTemplate"),
    reservationTemplate: get("reservationTemplate"),
  };
}

export type LibrarySettings = Awaited<ReturnType<typeof getLibrarySettings>>;
