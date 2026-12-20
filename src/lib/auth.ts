import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { hashPin, verifyPin } from "@/lib/pin";
import { readSession, SESSION_COOKIE, SESSION_DAYS, signSession } from "@/lib/session";
import { getSetting, setSetting } from "@/lib/settings";

export type Volunteer = { device: string; pinVersion: number };

async function currentPinVersion(): Promise<number> {
  return Number((await getSetting("pinVersion")) ?? "1") || 1;
}

/** Hash do PIN atual. Na primeira vez, cria a partir de INITIAL_PIN. */
async function currentPinHash(): Promise<string | null> {
  const stored = await getSetting("pinHash");
  if (stored) return stored;
  const initial = process.env.INITIAL_PIN;
  if (!initial) return null;
  const hash = await hashPin(initial);
  await setSetting("pinHash", hash);
  await setSetting("pinVersion", "1");
  return hash;
}

export async function getVolunteer(): Promise<Volunteer | null> {
  const jar = await cookies();
  const session = await readSession(jar.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  if (session.v !== (await currentPinVersion())) return null;
  return { device: session.d, pinVersion: session.v };
}

/** Use no início de toda página e ação da área do voluntário. */
export async function requireVolunteer(): Promise<Volunteer> {
  const v = await getVolunteer();
  if (!v) redirect("/entrar");
  return v;
}

async function writeSessionCookie(v: Volunteer) {
  const jar = await cookies();
  const token = await signSession({ v: v.pinVersion, d: v.device });
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.ALLOW_INSECURE_COOKIE !== "1",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
}

// Limite simples de tentativas por IP, em memória (há um único container).
const attempts = new Map<string, { count: number; until: number }>();
const MAX_ATTEMPTS = 5;
const LOCK_MS = 10 * 60_000;

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function loginWithPin(pin: string, device: string): Promise<ActionResult> {
  const ip = await clientIp();
  const now = Date.now();
  const entry = attempts.get(ip);
  if (entry && entry.count >= MAX_ATTEMPTS && entry.until > now) {
    const min = Math.ceil((entry.until - now) / 60_000);
    return { ok: false, error: `Muitas tentativas. Tente de novo em ${min} min.` };
  }
  const hash = await currentPinHash();
  if (!hash) return { ok: false, error: "O PIN ainda não foi configurado no servidor (INITIAL_PIN)." };
  if (!(await verifyPin(pin, hash))) {
    const count = entry && entry.until > now ? entry.count + 1 : 1;
    attempts.set(ip, { count, until: now + LOCK_MS });
    return { ok: false, error: "PIN incorreto." };
  }
  attempts.delete(ip);
  await writeSessionCookie({
    device: device.trim().slice(0, 60) || "Celular",
    pinVersion: await currentPinVersion(),
  });
  return { ok: true };
}

export async function renameDevice(v: Volunteer, device: string) {
  await writeSessionCookie({ ...v, device: device.trim().slice(0, 60) || "Celular" });
}

/** Troca o PIN e desconecta todos os celulares. Este celular continua conectado. */
export async function changePin(v: Volunteer, currentPin: string, newPin: string): Promise<ActionResult> {
  const hash = await currentPinHash();
  if (!hash || !(await verifyPin(currentPin, hash))) return { ok: false, error: "PIN atual incorreto." };
  const version = (await currentPinVersion()) + 1;
  await setSetting("pinHash", await hashPin(newPin));
  await setSetting("pinVersion", String(version));
  await writeSessionCookie({ device: v.device, pinVersion: version });
  return { ok: true };
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
}
