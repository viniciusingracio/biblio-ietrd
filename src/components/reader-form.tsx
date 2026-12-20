import { formatPhone } from "@/lib/text";

export function ReaderForm({
  action,
  values,
  then,
  submitLabel,
}: {
  action: (form: FormData) => Promise<void>;
  values?: { id: number; name: string; phone: string | null; note: string | null; active: boolean };
  then?: string;
  submitLabel: string;
}) {
  return (
    <form action={action} className="card space-y-4">
      {values && <input type="hidden" name="id" value={values.id} />}
      {then && <input type="hidden" name="then" value={then} />}
      <div>
        <label className="label" htmlFor="name">
          Nome
        </label>
        <input id="name" name="name" required maxLength={150} defaultValue={values?.name} className="input" autoComplete="off" />
      </div>
      <div>
        <label className="label" htmlFor="phone">
          WhatsApp (com DDD)
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          placeholder="(11) 98765-4321"
          defaultValue={formatPhone(values?.phone)}
          className="input"
          autoComplete="off"
        />
      </div>
      <div>
        <label className="label" htmlFor="note">
          Observação
        </label>
        <textarea id="note" name="note" rows={2} defaultValue={values?.note ?? ""} className="input" />
      </div>
      {values && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="active" defaultChecked={values.active} className="size-5" />
          Leitor ativo
        </label>
      )}
      <p className="text-xs text-stone-500">
        Nome e telefone são dados pessoais: ficam só na área do voluntário e nunca aparecem no catálogo.
      </p>
      <button type="submit" className="btn-primary w-full">
        {submitLabel}
      </button>
    </form>
  );
}
