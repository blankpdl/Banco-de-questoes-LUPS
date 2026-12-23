import type { Difficulty } from '@/types'

/** Linha lida de um arquivo, ainda não validada contra o banco. */
export interface ImportDraft {
  index: number
  title: string
  statement: string
  solution: string | null
  difficulty: string
  source: string
  institution: string | null
  discipline: string
  subject: string | null
  subsubject: string | null
  tags: string[]
}

export interface ParseResult {
  drafts: ImportDraft[]
  /** Erros do arquivo como um todo (formato inválido etc.). */
  errors: string[]
}

/** Contrato de uma fonte de importação. Novas fontes (ex.: OCR) implementam esta interface. */
export interface ImportSourceParser {
  id: string
  label: string
  extensions: string[]
  parse(text: string): ParseResult
}

export interface RowIssue {
  level: 'error' | 'warning'
  message: string
}

export interface ResolvedRow {
  draft: ImportDraft
  issues: RowIssue[]
  difficulty: Difficulty
  /** null quando a disciplina ainda não existe (será criada se permitido). */
  disciplineId: string | null
  subjectId: string | null
  selected: boolean
}

export const hasErrors = (row: ResolvedRow): boolean => row.issues.some((i) => i.level === 'error')
