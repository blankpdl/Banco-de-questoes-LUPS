import { supabase } from '@/database/client'
import type { Discipline, Subject } from '@/types'

function fail(error: { message: string; code?: string } | null): void {
  if (error) throw error
}

export async function listDisciplines(): Promise<Discipline[]> {
  const { data, error } = await supabase.from('disciplines').select('*').order('name')
  fail(error)
  return (data ?? []) as Discipline[]
}

export async function listSubjects(): Promise<Subject[]> {
  const { data, error } = await supabase.from('subjects').select('*').order('name')
  fail(error)
  return (data ?? []) as Subject[]
}

export async function createDiscipline(input: { name: string; description: string | null }): Promise<Discipline> {
  const { data, error } = await supabase.from('disciplines').insert(input).select().single()
  fail(error)
  return data as Discipline
}

export async function updateDiscipline(id: string, input: { name: string; description: string | null }): Promise<void> {
  const { error } = await supabase.from('disciplines').update(input).eq('id', id)
  fail(error)
}

export async function deleteDiscipline(id: string): Promise<void> {
  const { error } = await supabase.from('disciplines').delete().eq('id', id)
  fail(error)
}

export async function createSubject(input: {
  name: string
  discipline_id: string
  parent_id: string | null
}): Promise<Subject> {
  const { data, error } = await supabase.from('subjects').insert(input).select().single()
  fail(error)
  return data as Subject
}

export async function updateSubject(id: string, name: string): Promise<void> {
  const { error } = await supabase.from('subjects').update({ name }).eq('id', id)
  fail(error)
}

export async function deleteSubject(id: string): Promise<void> {
  const { error } = await supabase.from('subjects').delete().eq('id', id)
  fail(error)
}

export async function countQuestionsInDiscipline(disciplineId: string): Promise<number> {
  const { count, error } = await supabase
    .from('questions')
    .select('id', { count: 'exact', head: true })
    .eq('discipline_id', disciplineId)
  fail(error)
  return count ?? 0
}

export async function countQuestionsInSubjects(subjectIds: string[]): Promise<number> {
  if (subjectIds.length === 0) return 0
  const { count, error } = await supabase
    .from('questions')
    .select('id', { count: 'exact', head: true })
    .in('subject_id', subjectIds)
  fail(error)
  return count ?? 0
}
