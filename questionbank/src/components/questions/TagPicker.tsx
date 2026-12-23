import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Tag as TagIcon } from 'lucide-react'
import { useCatalog } from '@/contexts/CatalogContext'
import { useAuth } from '@/contexts/AuthContext'
import { useOutsideClick } from '@/hooks/useOutsideClick'
import { TagBadge } from './badges'
import { cn } from '@/utils/cn'

/** Seleção múltipla de tags em popover. Usada no formulário e nos filtros. */
export function TagPicker({
  value,
  onChange,
  compact = false,
}: {
  value: string[]
  onChange: (ids: string[]) => void
  compact?: boolean
}) {
  const { tags } = useCatalog()
  const { isAdmin } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useOutsideClick(ref, () => setOpen(false), open)

  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id])
  const selected = tags.filter((t) => value.includes(t.id))

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn('input flex items-center justify-between gap-2 text-left', compact && '!w-auto min-w-[8rem]')}
      >
        <span className="flex items-center gap-2 truncate">
          <TagIcon className="h-4 w-4 text-mute" />
          {value.length ? `${value.length} tag${value.length > 1 ? 's' : ''}` : 'Tags'}
        </span>
      </button>
      {open && (
        <div className="absolute z-30 mt-1 max-h-64 w-64 animate-fade-in overflow-y-auto rounded-lg border border-line bg-surface p-2 shadow-xl">
          {tags.length === 0 ? (
            <p className="p-2 text-sm text-mute">
              Nenhuma tag cadastrada.{' '}
              {isAdmin && (
                <Link to="/configuracoes" className="text-accent underline">
                  Criar tags
                </Link>
              )}
            </p>
          ) : (
            <ul className="space-y-0.5">
              {tags.map((t) => (
                <li key={t.id}>
                  <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-elevated">
                    <input type="checkbox" checked={value.includes(t.id)} onChange={() => toggle(t.id)} />
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: t.color }} />
                    {t.name}
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {!compact && selected.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {selected.map((t) => (
            <TagBadge key={t.id} tag={t} onRemove={() => toggle(t.id)} />
          ))}
        </div>
      )}
    </div>
  )
}
