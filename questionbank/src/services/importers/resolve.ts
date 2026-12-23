import { normalizeKey } from '@/utils/format'
import type { Catalog, Difficulty } from '@/types'
import type { ImportDraft, ResolvedRow, RowIssue } from './types'

const DIFFICULTY_ALIASES: Record<string, Difficulty> = {
  easy: 'easy',
  facil: 'easy',
  medium: 'medium',
  medio: 'medium',
  media: 'medium',
  hard: 'hard',
  dificil: 'hard',
}

export function parseDifficulty(value: string): Difficulty | null {
  return DIFFICULTY_ALIASES[normalizeKey(value)] ?? null
}

export interface ResolveOptions {
  /** Quando verdadeiro, disciplinas/assuntos/subassuntos inexistentes serão criados na importação. */
  createMissing: boolean
}

/** Valida cada linha e a associa às categorias existentes. Função pura (testável). */
export function resolveDrafts(
  drafts: ImportDraft[],
  catalog: Pick<Catalog, 'disciplines' | 'subjects'>,
  options: ResolveOptions,
): ResolvedRow[] {
  return drafts.map((draft) => {
    const issues: RowIssue[] = []
    const error = (message: string) => issues.push({ level: 'error', message })
    const warn = (message: string) => issues.push({ level: 'warning', message })

    if (!draft.title) error('Título ausente.')
    if (!draft.statement) error('Enunciado ausente.')
    if (!draft.source) error('Origem ausente.')
    if (!draft.discipline) error('Disciplina ausente.')

    let difficulty: Difficulty = 'medium'
    if (!draft.difficulty) warn('Dificuldade ausente: será usada "Médio".')
    else {
      const parsed = parseDifficulty(draft.difficulty)
      if (parsed) difficulty = parsed
      else error(`Dificuldade inválida: "${draft.difficulty}" (use Fácil, Médio ou Difícil).`)
    }

    let disciplineId: string | null = null
    let subjectId: string | null = null

    if (draft.discipline) {
      const discipline = catalog.disciplines.find((d) => normalizeKey(d.name) === normalizeKey(draft.discipline))
      if (discipline) disciplineId = discipline.id
      else if (options.createMissing) warn(`Disciplina "${draft.discipline}" será criada.`)
      else error(`Disciplina "${draft.discipline}" não existe.`)

      if (draft.subsubject && !draft.subject) error('Subassunto informado sem assunto.')

      if (draft.subject) {
        const assunto = disciplineId
          ? catalog.subjects.find(
              (s) => s.discipline_id === disciplineId && s.parent_id === null && normalizeKey(s.name) === normalizeKey(draft.subject ?? ''),
            )
          : undefined
        if (assunto) subjectId = assunto.id
        else if (options.createMissing) warn(`Assunto "${draft.subject}" será criado.`)
        else error(`Assunto "${draft.subject}" não existe nesta disciplina.`)

        if (draft.subsubject) {
          const sub = assunto
            ? catalog.subjects.find((s) => s.parent_id === assunto.id && normalizeKey(s.name) === normalizeKey(draft.subsubject ?? ''))
            : undefined
          if (sub) subjectId = sub.id
          else if (options.createMissing) warn(`Subassunto "${draft.subsubject}" será criado.`)
          else error(`Subassunto "${draft.subsubject}" não existe neste assunto.`)
        }
      }
    }

    const row: ResolvedRow = { draft, issues, difficulty, disciplineId, subjectId, selected: true }
    row.selected = !issues.some((i) => i.level === 'error')
    return row
  })
}
