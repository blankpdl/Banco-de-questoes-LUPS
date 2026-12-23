export type Difficulty = 'easy' | 'medium' | 'hard'
export type QuestionStatus = 'solved' | 'unanswered'

export interface Discipline {
  id: string
  name: string
  description: string | null
  created_at: string
}

export interface Subject {
  id: string
  discipline_id: string
  parent_id: string | null
  name: string
  created_at: string
}

export interface Tag {
  id: string
  name: string
  color: string
}

export interface QuestionFile {
  id: string
  question_id: string
  file_name: string
  storage_path: string
  file_type: string
  created_at: string
}

export interface QuestionRow {
  id: string
  public_id: string
  title: string
  statement: string
  solution: string | null
  difficulty: Difficulty
  status: QuestionStatus
  source: string
  institution: string | null
  discipline_id: string
  subject_id: string | null
  created_at: string
  updated_at: string
}

export interface TagRef {
  tag_id: string
}

/** Item da listagem (sem enunciado/resolução para manter a consulta leve). */
export type QuestionListItem = Omit<QuestionRow, 'statement' | 'solution'> & {
  question_tags: TagRef[]
}

export interface QuestionDetail extends QuestionRow {
  question_tags: TagRef[]
  question_files: QuestionFile[]
}

export interface QuestionInput {
  title: string
  statement: string
  solution: string | null
  difficulty: Difficulty
  source: string
  institution: string | null
  discipline_id: string
  subject_id: string | null
  tag_ids: string[]
}

export interface QuestionFilters {
  search: string
  disciplineId: string
  assuntoId: string
  subassuntoId: string
  difficulty: Difficulty | ''
  status: QuestionStatus | ''
  source: string
  institution: string
  tagIds: string[]
}

export type SortKey =
  | 'created_desc'
  | 'created_asc'
  | 'title_asc'
  | 'title_desc'
  | 'difficulty_asc'
  | 'difficulty_desc'

export interface QueryState {
  filters: QuestionFilters
  sort: SortKey
  page: number
  pageSize: number
}

export interface Catalog {
  disciplines: Discipline[]
  subjects: Subject[]
  tags: Tag[]
}
