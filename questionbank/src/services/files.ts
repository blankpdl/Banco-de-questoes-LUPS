import { STORAGE_BUCKET, supabase } from '@/database/client'
import { ACCEPTED_FILE_TYPES, MAX_FILE_SIZE } from '@/utils/labels'
import { formatBytes } from '@/utils/format'
import type { QuestionFile } from '@/types'

export function validateFile(file: File): string | null {
  if (!ACCEPTED_FILE_TYPES.includes(file.type)) return `"${file.name}": formato não suportado (use PNG, JPG, WEBP ou PDF).`
  if (file.size > MAX_FILE_SIZE) return `"${file.name}": excede o limite de ${formatBytes(MAX_FILE_SIZE)}.`
  return null
}

export function getPublicUrl(path: string): string {
  return supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path).data.publicUrl
}

function safeName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .slice(-80)
}

async function upload(path: string, file: File): Promise<void> {
  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw error
}

export async function uploadQuestionFile(questionId: string, file: File): Promise<QuestionFile> {
  const problem = validateFile(file)
  if (problem) throw new Error(problem)
  const path = `questions/${questionId}/${crypto.randomUUID()}-${safeName(file.name)}`
  await upload(path, file)
  const { data, error } = await supabase
    .from('question_files')
    .insert({ question_id: questionId, file_name: file.name, storage_path: path, file_type: file.type })
    .select()
    .single()
  if (error) {
    await supabase.storage.from(STORAGE_BUCKET).remove([path])
    throw error
  }
  return data as QuestionFile
}

export async function deleteQuestionFile(file: QuestionFile): Promise<void> {
  const { error } = await supabase.from('question_files').delete().eq('id', file.id)
  if (error) throw error
  await supabase.storage.from(STORAGE_BUCKET).remove([file.storage_path])
}

/** Substitui um anexo: envia o novo arquivo e, só depois, remove o antigo. */
export async function replaceQuestionFile(old: QuestionFile, file: File): Promise<QuestionFile> {
  const created = await uploadQuestionFile(old.question_id, file)
  await deleteQuestionFile(old)
  return created
}

/** Imagens inseridas dentro do enunciado/resolução (editor rico). */
export async function uploadEditorImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/') || validateFile(file)) {
    throw new Error('Use uma imagem PNG, JPG ou WEBP de até 10 MB.')
  }
  const path = `editor/${crypto.randomUUID()}-${safeName(file.name)}`
  await upload(path, file)
  return getPublicUrl(path)
}

export async function removeStoragePaths(paths: string[]): Promise<void> {
  if (paths.length === 0) return
  await supabase.storage.from(STORAGE_BUCKET).remove(paths)
}
