import type { Catalog, Discipline, QuestionFilters, Subject } from '@/types'

export interface SubjectNode extends Subject {
  children: Subject[]
}

export interface DisciplineNode extends Discipline {
  subjects: SubjectNode[]
}

/** Monta a árvore Disciplina → Assunto → Subassunto, ordenada por nome. */
export function buildTree(disciplines: Discipline[], subjects: Subject[]): DisciplineNode[] {
  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'pt-BR')
  return [...disciplines].sort(byName).map((d) => {
    const mine = subjects.filter((s) => s.discipline_id === d.id)
    const roots = mine.filter((s) => s.parent_id === null).sort(byName)
    return {
      ...d,
      subjects: roots.map((r) => ({
        ...r,
        children: mine.filter((s) => s.parent_id === r.id).sort(byName),
      })),
    }
  })
}

export interface Classification {
  discipline: Discipline | null
  assunto: Subject | null
  subassunto: Subject | null
}

/** Dado discipline_id/subject_id de uma questão, resolve Disciplina, Assunto e Subassunto. */
export function resolveClassification(
  q: { discipline_id: string; subject_id: string | null },
  catalog: Pick<Catalog, 'disciplines' | 'subjects'>,
): Classification {
  const discipline = catalog.disciplines.find((d) => d.id === q.discipline_id) ?? null
  const subject = q.subject_id ? (catalog.subjects.find((s) => s.id === q.subject_id) ?? null) : null
  if (!subject) return { discipline, assunto: null, subassunto: null }
  if (subject.parent_id) {
    const parent = catalog.subjects.find((s) => s.id === subject.parent_id) ?? null
    return { discipline, assunto: parent, subassunto: subject }
  }
  return { discipline, assunto: subject, subassunto: null }
}

/** IDs de subjects a filtrar no banco (null = sem filtro de subject). */
export function subjectIdsForFilter(
  filters: Pick<QuestionFilters, 'assuntoId' | 'subassuntoId'>,
  subjects: Subject[],
): string[] | null {
  if (filters.subassuntoId) return [filters.subassuntoId]
  if (filters.assuntoId) {
    const children = subjects.filter((s) => s.parent_id === filters.assuntoId).map((s) => s.id)
    return [filters.assuntoId, ...children]
  }
  return null
}

/** Descendentes (inclusive o próprio) de um subject. */
export function subjectWithDescendants(id: string, subjects: Subject[]): string[] {
  return [id, ...subjects.filter((s) => s.parent_id === id).map((s) => s.id)]
}
