import { Search, X } from 'lucide-react'
import { TagPicker } from './TagPicker'
import { TagBadge } from './badges'
import { Button } from '@/components/ui/Button'
import { useCatalog } from '@/contexts/CatalogContext'
import { DIFFICULTIES, DIFFICULTY_LABEL, SORT_OPTIONS, STATUSES, STATUS_LABEL } from '@/utils/labels'
import type { Difficulty, QuestionFilters, QuestionStatus, SortKey } from '@/types'

interface Props {
  filters: QuestionFilters
  searchText: string
  sort: SortKey
  sources: string[]
  institutions: string[]
  activeCount: number
  onSearchText: (v: string) => void
  onFilters: (patch: Partial<QuestionFilters>) => void
  onSort: (s: SortKey) => void
  onClear: () => void
}

export function QuestionFilterBar(p: Props) {
  const { disciplines, subjects, tagsById } = useCatalog()
  const { filters: f } = p
  const assuntos = subjects.filter((s) => s.discipline_id === f.disciplineId && s.parent_id === null)
  const subassuntos = subjects.filter((s) => s.parent_id === f.assuntoId)

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
          <input
            className="input !pl-9"
            type="search"
            placeholder="Buscar por título, enunciado ou identificador (ex.: Q-0001)"
            value={p.searchText}
            onChange={(e) => p.onSearchText(e.target.value)}
          />
        </div>
        <select className="input sm:!w-60" value={p.sort} onChange={(e) => p.onSort(e.target.value as SortKey)} aria-label="Ordenar por">
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-8">
        <select className="input" aria-label="Disciplina" value={f.disciplineId} onChange={(e) => p.onFilters({ disciplineId: e.target.value, assuntoId: '', subassuntoId: '' })}>
          <option value="">Disciplina</option>
          {disciplines.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select className="input" aria-label="Assunto" value={f.assuntoId} disabled={!f.disciplineId} onChange={(e) => p.onFilters({ assuntoId: e.target.value, subassuntoId: '' })}>
          <option value="">Assunto</option>
          {assuntos.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select className="input" aria-label="Subassunto" value={f.subassuntoId} disabled={!f.assuntoId || subassuntos.length === 0} onChange={(e) => p.onFilters({ subassuntoId: e.target.value })}>
          <option value="">Subassunto</option>
          {subassuntos.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select className="input" aria-label="Dificuldade" value={f.difficulty} onChange={(e) => p.onFilters({ difficulty: e.target.value as Difficulty | '' })}>
          <option value="">Dificuldade</option>
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d}>
              {DIFFICULTY_LABEL[d]}
            </option>
          ))}
        </select>
        <select className="input" aria-label="Status" value={f.status} onChange={(e) => p.onFilters({ status: e.target.value as QuestionStatus | '' })}>
          <option value="">Status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <select className="input" aria-label="Origem" value={f.source} onChange={(e) => p.onFilters({ source: e.target.value })}>
          <option value="">Origem</option>
          {p.sources.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select className="input" aria-label="Instituição" value={f.institution} onChange={(e) => p.onFilters({ institution: e.target.value })}>
          <option value="">Instituição</option>
          {p.institutions.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <TagPicker compact value={f.tagIds} onChange={(tagIds) => p.onFilters({ tagIds })} />
      </div>

      {(p.activeCount > 0 || f.tagIds.length > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          {f.tagIds.map((id) => {
            const tag = tagsById.get(id)
            return tag ? <TagBadge key={id} tag={tag} onRemove={() => p.onFilters({ tagIds: f.tagIds.filter((t) => t !== id) })} /> : null
          })}
          <Button size="sm" variant="ghost" onClick={p.onClear}>
            <X className="h-3.5 w-3.5" /> Limpar filtros ({p.activeCount})
          </Button>
        </div>
      )}
    </div>
  )
}
