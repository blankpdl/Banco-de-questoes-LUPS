import { Link, useNavigate } from 'react-router-dom'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { DifficultyBadge, StatusBadge, TagBadge } from './badges'
import { useCatalog } from '@/contexts/CatalogContext'
import { resolveClassification } from '@/utils/catalog'
import { cn } from '@/utils/cn'
import type { QuestionListItem, SortKey } from '@/types'

function SortHeader({ label, asc, desc, sort, onSort, className }: { label: string; asc: SortKey; desc: SortKey; sort: SortKey; onSort: (s: SortKey) => void; className?: string }) {
  const active = sort === asc || sort === desc
  return (
    <th className={cn('px-4 py-3 text-left font-medium', className)}>
      <button type="button" onClick={() => onSort(sort === asc ? desc : asc)} className={cn('inline-flex items-center gap-1 uppercase tracking-wide hover:text-ink', active && 'text-ink')}>
        {label}
        {sort === asc && <ArrowUp className="h-3 w-3" />}
        {sort === desc && <ArrowDown className="h-3 w-3" />}
      </button>
    </th>
  )
}

export function QuestionTable({ items, sort, onSort, dimmed }: { items: QuestionListItem[]; sort: SortKey; onSort: (s: SortKey) => void; dimmed?: boolean }) {
  const catalog = useCatalog()
  const navigate = useNavigate()

  return (
    <div className={cn('overflow-x-auto transition-opacity', dimmed && 'opacity-50')}>
      <table className="w-full min-w-[640px] text-sm">
        <thead className="border-b border-line text-xs text-mute">
          <tr>
            <th className="w-10 px-4 py-3 text-left font-medium uppercase tracking-wide">St.</th>
            <th className="px-4 py-3 text-left font-medium uppercase tracking-wide">ID</th>
            <SortHeader label="Título" asc="title_asc" desc="title_desc" sort={sort} onSort={onSort} />
            <th className="hidden px-4 py-3 text-left font-medium uppercase tracking-wide lg:table-cell">Disciplina</th>
            <th className="hidden px-4 py-3 text-left font-medium uppercase tracking-wide xl:table-cell">Assunto</th>
            <SortHeader label="Dificuldade" asc="difficulty_asc" desc="difficulty_desc" sort={sort} onSort={onSort} />
            <th className="hidden px-4 py-3 text-left font-medium uppercase tracking-wide md:table-cell">Tags</th>
          </tr>
        </thead>
        <tbody>
          {items.map((q) => {
            const c = resolveClassification(q, catalog)
            const tags = q.question_tags.map((t) => catalog.tagsById.get(t.tag_id)).filter((t) => t !== undefined)
            return (
              <tr key={q.id} onClick={() => navigate(`/questoes/${q.public_id}`)} className="group cursor-pointer border-b border-line/60 last:border-0 hover:bg-elevated/60">
                <td className="px-4 py-3">
                  <StatusBadge value={q.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-mute">{q.public_id}</td>
                <td className="px-4 py-3">
                  <Link to={`/questoes/${q.public_id}`} onClick={(e) => e.stopPropagation()} className="font-medium group-hover:text-accent">
                    {q.title}
                  </Link>
                  <div className="mt-0.5 text-xs text-mute lg:hidden">
                    {[c.discipline?.name, c.assunto?.name, c.subassunto?.name].filter(Boolean).join(' › ')}
                  </div>
                </td>
                <td className="hidden px-4 py-3 text-mute lg:table-cell">{c.discipline?.name ?? '—'}</td>
                <td className="hidden px-4 py-3 text-mute xl:table-cell">
                  {c.assunto ? c.assunto.name + (c.subassunto ? ` › ${c.subassunto.name}` : '') : '—'}
                </td>
                <td className="px-4 py-3">
                  <DifficultyBadge value={q.difficulty} />
                </td>
                <td className="hidden px-4 py-3 md:table-cell">
                  <div className="flex flex-wrap gap-1">
                    {tags.map((t) => (
                      <TagBadge key={t.id} tag={t} />
                    ))}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
