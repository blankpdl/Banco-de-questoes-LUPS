import { createDiscipline, createSubject } from '@/services/categories'
import { createQuestion } from '@/services/questions'
import { ensureTags } from '@/services/tags'
import { normalizeKey } from '@/utils/format'
import { ensureHtml } from '@/utils/sanitize'
import { errorMessage } from '@/utils/errors'
import type { Catalog } from '@/types'
import type { ResolvedRow } from './types'

export interface CommitResult {
  created: number
  failed: Array<{ index: number; title: string; message: string }>
}

/** Cria categorias/tags ausentes e grava as linhas selecionadas, uma a uma (erros ficam isolados por linha). */
export async function commitImport(
  rows: ResolvedRow[],
  catalog: Catalog,
  onProgress?: (done: number, total: number) => void,
): Promise<CommitResult> {
  const result: CommitResult = { created: 0, failed: [] }
  const selected = rows.filter((r) => r.selected)

  const disciplines = new Map(catalog.disciplines.map((d) => [normalizeKey(d.name), d.id]))
  const subjects = new Map(
    catalog.subjects.map((s) => [`${s.discipline_id}|${s.parent_id ?? ''}|${normalizeKey(s.name)}`, s.id]),
  )

  const allTagNames = selected.flatMap((r) => r.draft.tags)
  const tagMap = await ensureTags(allTagNames, catalog.tags)

  let done = 0
  for (const row of selected) {
    const { draft } = row
    try {
      const dKey = normalizeKey(draft.discipline)
      let disciplineId = disciplines.get(dKey)
      if (!disciplineId) {
        disciplineId = (await createDiscipline({ name: draft.discipline.trim(), description: null })).id
        disciplines.set(dKey, disciplineId)
      }

      let subjectId: string | null = null
      let parentId: string | null = null
      for (const name of [draft.subject, draft.subsubject]) {
        if (!name) break
        const key = `${disciplineId}|${parentId ?? ''}|${normalizeKey(name)}`
        let id = subjects.get(key)
        if (!id) {
          id = (await createSubject({ name: name.trim(), discipline_id: disciplineId, parent_id: parentId })).id
          subjects.set(key, id)
        }
        subjectId = id
        parentId = id
      }

      await createQuestion({
        title: draft.title,
        statement: ensureHtml(draft.statement),
        solution: draft.solution ? ensureHtml(draft.solution) : null,
        difficulty: row.difficulty,
        source: draft.source,
        institution: draft.institution,
        discipline_id: disciplineId,
        subject_id: subjectId,
        tag_ids: draft.tags.map((t) => tagMap.get(normalizeKey(t))?.id).filter((id): id is string => Boolean(id)),
      })
      result.created += 1
    } catch (e) {
      result.failed.push({ index: draft.index, title: draft.title, message: errorMessage(e) })
    }
    done += 1
    onProgress?.(done, selected.length)
  }
  return result
}
