"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <form action={action} className="card space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label htmlFor="pin" className="label">
          PIN da biblioteca
        </label>
        <input
          id="pin"
          name="pin"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          required
          autoFocus
          className="input text-center text-2xl tracking-[0.4em]"
        />
      </div>
      <div>
        <label htmlFor="device" className="label">
          Apelido deste celular
        </label>
        <input id="device" name="device" placeholder="Ex.: celular da Maria" className="input" maxLength={60} />
        <p className="mt-1 text-xs text-stone-500">Aparece nos empréstimos registrados por este aparelho.</p>
      </div>
      {state.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{state.error}</p>}
      <button type="submit" className="btn-primary w-full" disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
