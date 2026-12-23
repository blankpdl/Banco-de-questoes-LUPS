import { CheckCircle2, CircleDashed } from 'lucide-react'
import { DIFFICULTY_LABEL, STATUS_LABEL } from '@/utils/labels'
import { cn } from '@/utils/cn'
import type { Difficulty, QuestionStatus, Tag } from '@/types'

const DIFFICULTY_STYLE: Record<Difficulty, string> = {
  easy: 'text-easy',
  medium: 'text-medium',
  hard: 'text-hard',
}

export function DifficultyBadge({ value }: { value: Difficulty }) {
  return <span className={cn('text-sm font-medium', DIFFICULTY_STYLE[value])}>{DIFFICULTY_LABEL[value]}</span>
}

export function StatusBadge({ value, withLabel = false }: { value: QuestionStatus; withLabel?: boolean }) {
  const solved = value === 'solved'
  const Icon = solved ? CheckCircle2 : CircleDashed
  return (
    <span
      title={STATUS_LABEL[value]}
      className={cn('inline-flex items-center gap-1.5 text-sm', solved ? 'text-easy' : 'text-mute')}
    >
      <Icon className="h-4 w-4" />
      {withLabel && STATUS_LABEL[value]}
    </span>
  )
}

export function TagBadge({ tag, onRemove }: { tag: Tag; onRemove?: () => void }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs"
      style={{ borderColor: `${tag.color}66`, backgroundColor: `${tag.color}1f`, color: tag.color }}
    >
      {tag.name}
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={`Remover ${tag.name}`} className="opacity-70 hover:opacity-100">
          ×
        </button>
      )}
    </span>
  )
}
