import type { Difficulty, QuestionStatus, SortKey } from '@/types'

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Fácil',
  medium: 'Médio',
  hard: 'Difícil',
}

export const STATUS_LABEL: Record<QuestionStatus, string> = {
  solved: 'Resolvido',
  unanswered: 'Sem resposta',
}

export const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard']
export const STATUSES: QuestionStatus[] = ['solved', 'unanswered']

export const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: 'created_desc', label: 'Mais recentes' },
  { value: 'created_asc', label: 'Mais antigas' },
  { value: 'title_asc', label: 'Título (A–Z)' },
  { value: 'title_desc', label: 'Título (Z–A)' },
  { value: 'difficulty_asc', label: 'Dificuldade (fácil → difícil)' },
  { value: 'difficulty_desc', label: 'Dificuldade (difícil → fácil)' },
]

export const ACCEPTED_FILE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
export const ACCEPT_ATTRIBUTE = '.png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf'
export const MAX_FILE_SIZE = 10 * 1024 * 1024
