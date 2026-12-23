import { supabase } from '@/database/client'
import { removeStoragePaths } from '@/services/files'
import type { QuestionDetail, QuestionFilters, QuestionInput, QuestionListItem, QuestionRow, SortKey } from '@/types'

const LIST_COLUMNS =
  'id, public_id, title, difficulty, status, source, institution, discipline_id, subject_id, created_at, updated_at, question_tags(tag_id)'

export interface ListParams {
  filters: QuestionFilters
  /** IDs de assunto/subassunto resolvidos a partir do filtro (null = sem filtro). */
  subjectIds: string[] | null
  sort: SortKey
  page: number
  pageSize: number
}

export interface ListResult {
  items: QuestionListItem[]
  total: number
}

/** Remove caracteres que quebrariam a sintaxe do filtro `or` do PostgREST. */
export function sanitizeSearchTerm(term: string): string {
  return term.replace(/[,()"\\%_*]/g, ' ').replace(/\s+/g, ' ').trim()
}

export async function listQuestions(params: ListParams): Promise<ListResult> {
  const { filters, subjectIds, sort, page, pageSize } = params

  // Um embed "inner" por tag => a questão precisa ter TODAS as tags selecionadas.
  const tagEmbeds = filters.tagIds.map((_, i) => `tagf${i}:question_tags!inner(tag_id)`)
  const select = [LIST_COLUMNS, ...tagEmbeds].join(', ')

  let query = supabase.from('questions').select(select, { count: 'exact' })

  if (filters.disciplineId) query = query.eq('discipline_id', filters.disciplineId)
  if (subjectIds) query = query.in('subject_id', subjectIds)
  if (filters.difficulty) query = query.eq('difficulty', filters.difficulty)
  if (filters.status) query = query.eq('status', filters.status)
  if (filters.source) query = query.eq('source', filters.source)
  if (filters.institution) query = query.eq('institution', filters.institution)
  filters.tagIds.forEach((id, i) => {
    query = query.eq(`tagf${i}.tag_id`, id)
  })

  const term = sanitizeSearchTerm(filters.search)
  if (term) {
    query = query.or(`title.ilike.%${term}%,public_id.ilike.%${term}%,statement_text.ilike.%${term}%`)
  }

  switch (sort) {
    case 'created_asc':
      query = query.order('created_at', { ascending: true })
      break
    case 'title_asc':
      query = query.order('title', { ascending: true })
      break
    case 'title_desc':
      query = query.order('title', { ascending: false })
      break
    case 'difficulty_asc':
      query = query.order('difficulty', { ascending: true }).order('created_at', { ascending: false })
      break
    case 'difficulty_desc':
      query = query.order('difficulty', { ascending: false }).order('created_at', { ascending: false })
      break
    default:
      query = query.order('created_at', { ascending: false })
  }
  query = query.order('id', { ascending: true })

  const from = (page - 1) * pageSize
  const { data, error, count } = await query.range(from, from + pageSize - 1)
  if (error) throw error
  return { items: (data ?? []) as unknown as QuestionListItem[], total: count ?? 0 }
}

export async function getQuestionByPublicId(publicId: string): Promise<QuestionDetail | null> {
  const { data, error } = await supabase
    .from('questions')
    .select('*, question_tags(tag_id), question_files(*)')
    .eq('public_id', publicId)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const detail = data as unknown as QuestionDetail
  detail.question_files = [...detail.question_files].sort((a, b) => a.created_at.localeCompare(b.created_at))
  return detail
}

function toRow(input: QuestionInput) {
  const { tag_ids: _tagIds, ...row } = input
  void _tagIds
  return row
}

async function replaceTags(questionId: string, tagIds: string[]): Promise<void> {
  const { data, error } = await supabase.from('question_tags').select('tag_id').eq('question_id', questionId)
  if (error) throw error
  const current = new Set((data ?? []).map((r: { tag_id: string }) => r.tag_id))
  const wanted = new Set(tagIds)
  const toRemove = [...current].filter((id) => !wanted.has(id))
  const toAdd = [...wanted].filter((id) => !current.has(id))
  if (toRemove.length) {
    const { error: e } = await supabase.from('question_tags').delete().eq('question_id', questionId).in('tag_id', toRemove)
    if (e) throw e
  }
  if (toAdd.length) {
    const { error: e } = await supabase
      .from('question_tags')
      .insert(toAdd.map((tag_id) => ({ question_id: questionId, tag_id })))
    if (e) throw e
  }
}

export async function createQuestion(input: QuestionInput): Promise<QuestionRow> {
  const { data, error } = await supabase.from('questions').insert(toRow(input)).select().single()
  if (error) throw error
  const created = data as QuestionRow
  try {
    await replaceTags(created.id, input.tag_ids)
  } catch (e) {
    await supabase.from('questions').delete().eq('id', created.id) // evita questão "pela metade"
    throw e
  }
  return created
}

export async function updateQuestion(id: string, input: QuestionInput): Promise<QuestionRow> {
  const { data, error } = await supabase.from('questions').update(toRow(input)).eq('id', id).select().single()
  if (error) throw error
  await replaceTags(id, input.tag_ids)
  return data as QuestionRow
}

export async function updateClassification(
  id: string,
  disciplineId: string,
  subjectId: string | null,
): Promise<void> {
  const { error } = await supabase
    .from('questions')
    .update({ discipline_id: disciplineId, subject_id: subjectId })
    .eq('id', id)
  if (error) throw error
}

/** Define (ou remove, com null) a resolução. O status é derivado automaticamente no banco. */
export async function updateSolution(id: string, solution: string | null): Promise<void> {
  const { error } = await supabase.from('questions').update({ solution }).eq('id', id)
  if (error) throw error
}

export async function deleteQuestion(question: Pick<QuestionDetail, 'id' | 'question_files'>): Promise<void> {
  const { error } = await supabase.from('questions').delete().eq('id', question.id)
  if (error) throw error
  await removeStoragePaths(question.question_files.map((f) => f.storage_path))
}

async function distinctValues(view: 'question_sources' | 'question_institutions'): Promise<string[]> {
  const { data, error } = await supabase.from(view).select('value')
  if (error) throw error
  return (data ?? []).map((r: { value: string }) => r.value)
}

export async function listFacets(): Promise<{ sources: string[]; institutions: string[] }> {
  const [sources, institutions] = await Promise.all([
    distinctValues('question_sources'),
    distinctValues('question_institutions'),
  ])
  return { sources, institutions }
}
