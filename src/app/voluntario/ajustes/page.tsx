import { Flash, PageTitle } from "@/components/ui";
import { changePinAction, renameDeviceAction, saveSettingsAction } from "@/app/voluntario/actions";
import { requireVolunteer } from "@/lib/auth";
import { getLibrarySettings } from "@/lib/settings";

export default async function SettingsPage({ searchParams }: PageProps<"/voluntario/ajustes">) {
  const sp = await searchParams;
  const v = await requireVolunteer();
  const s = await getLibrarySettings();

  return (
    <div className="space-y-6">
      <PageTitle back={{ href: "/voluntario/mais", label: "Mais" }}>Ajustes</PageTitle>
      <Flash msg={sp.msg} erro={sp.erro} />

      <section className="card space-y-3">
        <h2 className="font-semibold">Este celular</h2>
        <form action={renameDeviceAction} className="flex gap-2">
          <input name="device" defaultValue={v.device} maxLength={60} className="input" aria-label="Apelido deste celular" />
          <button className="btn-secondary">Salvar</button>
        </form>
        <p className="text-xs text-stone-500">O apelido aparece nos empréstimos e devoluções registrados por aqui.</p>
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">Empréstimos e mensagens</h2>
        <form action={saveSettingsAction} className="space-y-3">
          <div>
            <label className="label" htmlFor="libraryName">
              Nome da biblioteca (usado nas mensagens)
            </label>
            <input id="libraryName" name="libraryName" defaultValue={s.libraryName} className="input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="loanDays">
                Prazo (dias)
              </label>
              <input id="loanDays" name="loanDays" type="number" min={1} max={120} defaultValue={s.loanDays} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="maxRenewals">
                Renovações máximas
              </label>
              <input id="maxRenewals" name="maxRenewals" type="number" min={0} max={20} defaultValue={s.maxRenewals} className="input" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="reminderTemplate">
              Lembrete de devolução
            </label>
            <textarea id="reminderTemplate" name="reminderTemplate" rows={4} defaultValue={s.reminderTemplate} className="input" />
            <p className="mt-1 text-xs text-stone-500">
              Use {"{nome}"}, {"{titulo}"}, {"{situacao}"} (ex.: “vence em 22/12”), {"{vencimento}"} e {"{biblioteca}"}.
            </p>
          </div>
          <div>
            <label className="label" htmlFor="reservationTemplate">
              Aviso de reserva separada
            </label>
            <textarea id="reservationTemplate" name="reservationTemplate" rows={3} defaultValue={s.reservationTemplate} className="input" />
            <p className="mt-1 text-xs text-stone-500">Use {"{nome}"}, {"{titulo}"} e {"{biblioteca}"}.</p>
          </div>
          <button className="btn-primary w-full">Salvar ajustes</button>
        </form>
      </section>

      <section className="card">
        <h2 className="mb-1 font-semibold">Trocar o PIN da biblioteca</h2>
        <p className="mb-3 text-sm text-stone-600">
          Todos os outros celulares serão desconectados e vão pedir o novo PIN uma vez.
        </p>
        <form action={changePinAction} className="space-y-3">
          <input name="current" type="password" inputMode="numeric" required placeholder="PIN atual" className="input" autoComplete="current-password" />
          <input name="next" type="password" inputMode="numeric" required placeholder="Novo PIN (4 a 12 números)" className="input" autoComplete="new-password" />
          <input name="confirm" type="password" inputMode="numeric" required placeholder="Repita o novo PIN" className="input" autoComplete="new-password" />
          <button className="btn-secondary w-full">Trocar PIN</button>
        </form>
      </section>
    </div>
  );
}
