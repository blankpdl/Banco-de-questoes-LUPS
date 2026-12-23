interface ErrorLike {
  message?: unknown
  code?: unknown
  details?: unknown
}

/** Converte erros do Supabase/PostgREST/Storage em mensagens legíveis. */
export function errorMessage(error: unknown): string {
  if (!error) return 'Erro desconhecido.'
  if (typeof error === 'string') return error
  const e = error as ErrorLike
  const code = typeof e.code === 'string' ? e.code : ''
  const message = typeof e.message === 'string' ? e.message : ''

  switch (code) {
    case '23503':
      return message.includes('violates foreign key constraint') && message.includes('delete')
        ? 'Este item está em uso (por questões ou subitens) e não pode ser excluído.'
        : 'Referência inválida: o item relacionado não existe ou está em uso.'
    case '23505':
      return 'Já existe um registro com esse nome/identificador.'
    case '23514':
      return message || 'Os dados informados violam uma regra do banco.'
    case '42501':
      return 'Permissão negada. Entre com uma conta de administrador.'
    case 'PGRST301':
    case 'PGRST303':
      return 'Sessão expirada. Entre novamente.'
  }
  if (/row-level security/i.test(message)) return 'Permissão negada. Entre com uma conta de administrador.'
  if (/Failed to fetch|NetworkError/i.test(message)) return 'Falha de conexão com o Supabase. Verifique sua internet e as variáveis de ambiente.'
  return message || 'Erro inesperado.'
}
