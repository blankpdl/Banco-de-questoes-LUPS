import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { listDisciplines, listSubjects } from '@/services/categories'
import { listTags } from '@/services/tags'
import { errorMessage } from '@/utils/errors'
import type { Catalog, Tag } from '@/types'

interface CatalogState extends Catalog {
  loading: boolean
  error: string | null
  tagsById: Map<string, Tag>
  reload: () => Promise<void>
}

const CatalogContext = createContext<CatalogState | null>(null)

/** Carrega disciplinas, assuntos e tags uma vez; páginas de gerenciamento chamam `reload` após alterações. */
export function CatalogProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Catalog>({ disciplines: [], subjects: [], tags: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      const [disciplines, subjects, tags] = await Promise.all([listDisciplines(), listSubjects(), listTags()])
      setData({ disciplines, subjects, tags })
      setError(null)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const value = useMemo<CatalogState>(
    () => ({ ...data, loading, error, reload, tagsById: new Map(data.tags.map((t) => [t.id, t])) }),
    [data, loading, error, reload],
  )
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export function useCatalog(): CatalogState {
  const ctx = useContext(CatalogContext)
  if (!ctx) throw new Error('useCatalog fora do CatalogProvider')
  return ctx
}
