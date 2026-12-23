import { supabase } from '@/database/client'
import { normalizeKey } from '@/utils/format'
import type { Tag } from '@/types'

export const DEFAULT_TAG_COLOR = '#6366f1'

export async function listTags(): Promise<Tag[]> {
  const { data, error } = await supabase.from('tags').select('*').order('name')
  if (error) throw error
  return (data ?? []) as Tag[]
}

export async function createTag(input: { name: string; color: string }): Promise<Tag> {
  const { data, error } = await supabase.from('tags').insert(input).select().single()
  if (error) throw error
  return data as Tag
}

export async function updateTag(id: string, input: { name: string; color: string }): Promise<void> {
  const { error } = await supabase.from('tags').update(input).eq('id', id)
  if (error) throw error
}

export async function deleteTag(id: string): Promise<void> {
  const { error } = await supabase.from('tags').delete().eq('id', id)
  if (error) throw error
}

/** Retorna as tags pelo nome (sem diferenciar maiúsculas/acentos), criando as que não existem. */
export async function ensureTags(names: string[], existing: Tag[]): Promise<Map<string, Tag>> {
  const map = new Map<string, Tag>(existing.map((t) => [normalizeKey(t.name), t]))
  for (const raw of names) {
    const name = raw.trim()
    const key = normalizeKey(name)
    if (!name || map.has(key)) continue
    map.set(key, await createTag({ name, color: DEFAULT_TAG_COLOR }))
  }
  return map
}
