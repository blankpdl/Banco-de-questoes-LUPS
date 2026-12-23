import { useCatalog } from '@/contexts/CatalogContext'
import { Field } from '@/components/ui/Field'

export interface ClassificationValue {
  disciplineId: string
  assuntoId: string
  subassuntoId: string
}

interface Props {
  value: ClassificationValue
  onChange: (value: ClassificationValue) => void
  errors?: { discipline?: string }
}

/** Seletores em cascata: Disciplina → Assunto → Subassunto (lidos do banco). */
export function ClassificationSelect({ value, onChange, errors }: Props) {
  const { disciplines, subjects } = useCatalog()
  const assuntos = subjects.filter((s) => s.discipline_id === value.disciplineId && s.parent_id === null)
  const subassuntos = subjects.filter((s) => s.parent_id === value.assuntoId)

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label="Disciplina" required error={errors?.discipline}>
        <select
          className="input"
          value={value.disciplineId}
          onChange={(e) => onChange({ disciplineId: e.target.value, assuntoId: '', subassuntoId: '' })}
        >
          <option value="">Selecione…</option>
          {disciplines.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Assunto">
        <select
          className="input"
          value={value.assuntoId}
          disabled={!value.disciplineId}
          onChange={(e) => onChange({ ...value, assuntoId: e.target.value, subassuntoId: '' })}
        >
          <option value="">Nenhum</option>
          {assuntos.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Subassunto">
        <select
          className="input"
          value={value.subassuntoId}
          disabled={!value.assuntoId || subassuntos.length === 0}
          onChange={(e) => onChange({ ...value, subassuntoId: e.target.value })}
        >
          <option value="">Nenhum</option>
          {subassuntos.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </Field>
    </div>
  )
}

export const toSubjectId = (v: ClassificationValue): string | null => v.subassuntoId || v.assuntoId || null
