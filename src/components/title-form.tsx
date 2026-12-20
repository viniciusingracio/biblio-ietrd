type Subject = { id: number; name: string };
type Values = {
  id?: number;
  number?: number;
  title?: string;
  author?: string | null;
  subjectId?: number | null;
  isbn?: string | null;
  location?: string | null;
  coverUrl?: string | null;
  synopsis?: string | null;
};

export function TitleForm({
  action,
  subjects,
  values = {},
  isNew,
  submitLabel,
}: {
  action: (form: FormData) => Promise<void>;
  subjects: Subject[];
  values?: Values;
  isNew?: boolean;
  submitLabel: string;
}) {
  return (
    <form action={action} className="card space-y-4">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="label" htmlFor="number">
            Número
          </label>
          <input
            id="number"
            name="number"
            type="number"
            min={1}
            required
            defaultValue={values.number}
            readOnly={!isNew}
            className="input font-mono read-only:bg-stone-100"
          />
        </div>
        {isNew && (
          <div>
            <label className="label" htmlFor="copies">
              Exemplares
            </label>
            <input id="copies" name="copies" type="number" min={1} max={99} defaultValue={1} className="input" />
          </div>
        )}
      </div>
      <div>
        <label className="label" htmlFor="title">
          Título
        </label>
        <input id="title" name="title" required maxLength={300} defaultValue={values.title} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="author">
          Autor
        </label>
        <input id="author" name="author" maxLength={200} defaultValue={values.author ?? ""} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="subjectId">
          Assunto
        </label>
        <select id="subjectId" name="subjectId" defaultValue={values.subjectId ?? ""} className="input">
          <option value="">— sem assunto —</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="location">
            Localização na estante
          </label>
          <input
            id="location"
            name="location"
            maxLength={200}
            defaultValue={values.location ?? ""}
            placeholder="Se vazio, usa a do assunto"
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="isbn">
            ISBN
          </label>
          <input id="isbn" name="isbn" inputMode="numeric" defaultValue={values.isbn ?? ""} className="input" />
        </div>
      </div>
      <details>
        <summary className="cursor-pointer text-sm font-medium text-stone-600">Capa e sinopse (opcional)</summary>
        <div className="mt-3 space-y-3">
          <div>
            <label className="label" htmlFor="coverUrl">
              Endereço da imagem da capa
            </label>
            <input id="coverUrl" name="coverUrl" type="url" defaultValue={values.coverUrl ?? ""} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="synopsis">
              Sinopse
            </label>
            <textarea id="synopsis" name="synopsis" rows={4} defaultValue={values.synopsis ?? ""} className="input" />
          </div>
        </div>
      </details>
      <button type="submit" className="btn-primary w-full">
        {submitLabel}
      </button>
    </form>
  );
}
