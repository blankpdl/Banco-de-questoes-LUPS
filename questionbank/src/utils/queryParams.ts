import type { Difficulty, QueryState, QuestionStatus, SortKey } from '@/types'

export const PAGE_SIZES = [10, 20, 50, 100]
const SORTS: SortKey[] = ['created_desc', 'created_asc', 'title_asc', 'title_desc', 'difficulty_asc', 'difficulty_desc']

export const DEFAULT_QUERY: QueryState = {
  filters: {
    search: '',
    disciplineId: '',
    assuntoId: '',
    subassuntoId: '',
    difficulty: '',
    status: '',
    source: '',
    institution: '',
    tagIds: [],
  },
  sort: 'created_desc',
  page: 1,
  pageSize: 20,
}

/** Lê o estado da listagem a partir da URL (filtros compartilháveis e persistentes ao atualizar a página). */
export function parseQuery(params: URLSearchParams): QueryState {
  const get = (k: string) => params.get(k) ?? ''
  const difficulty = get('diff')
  const status = get('st')
  const sort = get('sort') as SortKey
  const page = Number.parseInt(get('page'), 10)
  const size = Number.parseInt(get('size'), 10)
  return {
    filters: {
      search: get('q'),
      disciplineId: get('d'),
      assuntoId: get('a'),
      subassuntoId: get('s'),
      difficulty: ['easy', 'medium', 'hard'].includes(difficulty) ? (difficulty as Difficulty) : '',
      status: ['solved', 'unanswered'].includes(status) ? (status as QuestionStatus) : '',
      source: get('src'),
      institution: get('inst'),
      tagIds: get('tags') ? get('tags').split(',').filter(Boolean) : [],
    },
    sort: SORTS.includes(sort) ? sort : DEFAULT_QUERY.sort,
    page: Number.isFinite(page) && page > 0 ? page : 1,
    pageSize: PAGE_SIZES.includes(size) ? size : DEFAULT_QUERY.pageSize,
  }
}

export function serializeQuery(state: QueryState): URLSearchParams {
  const p = new URLSearchParams()
  const f = state.filters
  const set = (k: string, v: string) => v && p.set(k, v)
  set('q', f.search)
  set('d', f.disciplineId)
  set('a', f.assuntoId)
  set('s', f.subassuntoId)
  set('diff', f.difficulty)
  set('st', f.status)
  set('src', f.source)
  set('inst', f.institution)
  if (f.tagIds.length) p.set('tags', f.tagIds.join(','))
  if (state.sort !== DEFAULT_QUERY.sort) p.set('sort', state.sort)
  if (state.page > 1) p.set('page', String(state.page))
  if (state.pageSize !== DEFAULT_QUERY.pageSize) p.set('size', String(state.pageSize))
  return p
}

export function countActiveFilters(state: QueryState): number {
  const f = state.filters
  return [f.search, f.disciplineId, f.assuntoId, f.subassuntoId, f.difficulty, f.status, f.source, f.institution]
    .filter(Boolean).length + (f.tagIds.length ? 1 : 0)
}
