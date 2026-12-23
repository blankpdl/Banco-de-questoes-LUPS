import { normalizeKey } from '@/utils/format'
import type { ImportDraft } from './types'

/** Nomes de colunas aceitos (PT/EN), comparados sem acento e sem diferenciar maiúsculas. */
const ALIASES: Record<keyof Omit<ImportDraft, 'index'>, string[]> = {
  title: ['title', 'titulo'],
  statement: ['statement', 'enunciado'],
  solution: ['solution', 'resolucao', 'resposta'],
  difficulty: ['difficulty', 'dificuldade'],
  source: ['source', 'origem'],
  institution: ['institution', 'instituicao', 'professor', 'instituicao/professor'],
  discipline: ['discipline', 'disciplina'],
  subject: ['subject', 'assunto'],
  subsubject: ['subsubject', 'subassunto'],
  tags: ['tags', 'etiquetas'],
}

function pick(record: Record<string, unknown>, field: keyof typeof ALIASES): unknown {
  const wanted = ALIASES[field]
  for (const [key, value] of Object.entries(record)) {
    if (wanted.includes(normalizeKey(key))) return value
  }
  return undefined
}

const text = (v: unknown): string => (v === null || v === undefined ? '' : String(v).trim())
const optional = (v: unknown): string | null => text(v) || null

export function parseTags(value: unknown): string[] {
  const list = Array.isArray(value) ? value.map(text) : text(value).split(/[;,|]/)
  const seen = new Set<string>()
  const out: string[] = []
  for (const t of list.map((x) => x.trim()).filter(Boolean)) {
    const k = normalizeKey(t)
    if (!seen.has(k)) {
      seen.add(k)
      out.push(t)
    }
  }
  return out
}

export function normalizeRecord(record: Record<string, unknown>, index: number): ImportDraft {
  return {
    index,
    title: text(pick(record, 'title')),
    statement: text(pick(record, 'statement')),
    solution: optional(pick(record, 'solution')),
    difficulty: text(pick(record, 'difficulty')),
    source: text(pick(record, 'source')),
    institution: optional(pick(record, 'institution')),
    discipline: text(pick(record, 'discipline')),
    subject: optional(pick(record, 'subject')),
    subsubject: optional(pick(record, 'subsubject')),
    tags: parseTags(pick(record, 'tags')),
  }
}
