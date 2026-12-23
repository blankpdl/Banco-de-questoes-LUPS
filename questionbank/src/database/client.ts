import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Somente a chave pública (anon) é usada no frontend. A segurança vem das políticas RLS. */
export const isSupabaseConfigured = Boolean(url && anonKey)
export const supabaseHost = url ? new URL(url).host : ''

export const supabase = createClient(url ?? 'http://localhost:54321', anonKey ?? 'supabase-nao-configurado', {
  auth: { persistSession: true, autoRefreshToken: true },
})

export const STORAGE_BUCKET = 'question-files'
