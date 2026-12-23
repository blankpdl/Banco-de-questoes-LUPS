import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { QuestionFilterBar } from '@/components/questions/QuestionFilterBar'
import { QuestionTable } from '@/components/questions/QuestionTable'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState, ErrorState, LoadingView, PageHeader } from '@/components/ui/feedback'
import { useCatalog } from '@/contexts/CatalogContext'
import { useAuth } from '@/contexts/AuthContext'
import { useAsync } from '@/hooks/useAsync'
import { listFacets, listQuestions } from '@/services/questions'
import { subjectIdsForFilter } from '@/utils/catalog'
import { countActiveFilters, DEFAULT_QUERY, parseQuery, serializeQuery } from '@/utils/queryParams'
import type { QueryState } from '@/types'

function QuestionsBrowser() {
  const { subjects } = useCatalog()
  const { isAdmin } = useAuth()
  const [params, setParams] = useSearchParams()
  const query = useMemo(() => parseQuery(params), [params])
  const facets = useAsync(listFacets, [])

  const update = (fn: (q: QueryState) => QueryState) => setParams((prev) => serializeQuery(fn(parseQuery(prev))))

  // A busca é aplicada na URL com atraso (debounce) para não consultar o banco a cada tecla.
  const [searchText, setSearchText] = useState(query.filters.search)
  const timer = useRef<number | undefined>(undefined)
  const pending = useRef(false)
  const onSearchText = (v: string) => {
    setSearchText(v)
    window.clearTimeout(timer.current)
    pending.current = true
    timer.current = window.setTimeout(() => {
      pending.current = false
      update((q) => ({ ...q, filters: { ...q.filters, search: v }, page: 1 }))
    }, 350)
  }
  useEffect(() => {
    if (!pending.current) setSearchText(query.filters.search)
  }, [query.filters.search])
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const subjectIds = useMemo(() => subjectIdsForFilter(query.filters, subjects), [query.filters, subjects])
  const key = params.toString()
  const result = useAsync(
    () => listQuestions({ filters: query.filters, subjectIds, sort: query.sort, page: query.page, pageSize: query.pageSize }),
    [key, subjectIds?.join(',')],
  )

  const activeCount = countActiveFilters(query)
  const total = result.data?.total ?? 0

  return (
    <>
      <PageHeader
        title="Questões"
        description="Navegue, pesquise e filtre o banco de questões."
        actions={
          isAdmin && (
            <Link to="/upload" className="btn btn-primary">
              <Plus className="h-4 w-4" /> Nova questão
            </Link>
          )
        }
      />
      <div className="mb-4">
        <QuestionFilterBar
          filters={query.filters}
          searchText={searchText}
          sort={query.sort}
          sources={facets.data?.sources ?? []}
          institutions={facets.data?.institutions ?? []}
          activeCount={activeCount}
          onSearchText={onSearchText}
          onFilters={(patch) => update((q) => ({ ...q, filters: { ...q.filters, ...patch }, page: 1 }))}
          onSort={(sort) => update((q) => ({ ...q, sort, page: 1 }))}
          onClear={() => {
            window.clearTimeout(timer.current)
            pending.current = false
            setSearchText('')
            update((q) => ({ ...DEFAULT_QUERY, sort: q.sort, pageSize: q.pageSize }))
          }}
        />
      </div>

      <div className="card overflow-hidden">
        {result.error && !result.data ? (
          <ErrorState message={result.error} onRetry={result.reload} />
        ) : !result.data ? (
          <LoadingView />
        ) : result.data.items.length === 0 ? (
          <EmptyState
            title={activeCount ? 'Nenhuma questão encontrada' : 'O banco ainda não tem questões'}
            description={activeCount ? 'Ajuste ou limpe os filtros para ver mais resultados.' : isAdmin ? 'Cadastre a primeira questão ou importe um arquivo.' : 'Volte mais tarde.'}
            action={!activeCount && isAdmin ? <Link to="/upload" className="btn btn-primary">Adicionar questões</Link> : undefined}
          />
        ) : (
          <>
            {result.error && <p className="border-b border-line bg-danger/10 px-4 py-2 text-sm text-danger">{result.error}</p>}
            <QuestionTable items={result.data.items} sort={query.sort} dimmed={result.loading} onSort={(sort) => update((q) => ({ ...q, sort, page: 1 }))} />
            <Pagination
              page={query.page}
              pageSize={query.pageSize}
              total={total}
              onPage={(page) => update((q) => ({ ...q, page }))}
              onPageSize={(pageSize) => update((q) => ({ ...q, pageSize, page: 1 }))}
            />
          </>
        )}
      </div>
    </>
  )
}

export default function QuestionsPage() {
  const catalog = useCatalog()
  if (catalog.loading) return <LoadingView />
  if (catalog.error) return <ErrorState message={catalog.error} onRetry={() => void catalog.reload()} />
  return <QuestionsBrowser />
}
