import { Link, useNavigate, useParams } from 'react-router-dom'
import { QuestionForm } from '@/components/questions/QuestionForm'
import { EmptyState, ErrorState, LoadingView, PageHeader } from '@/components/ui/feedback'
import { useCatalog } from '@/contexts/CatalogContext'
import { useAsync } from '@/hooks/useAsync'
import { getQuestionByPublicId } from '@/services/questions'

export default function QuestionEditPage() {
  const { publicId = '' } = useParams()
  const navigate = useNavigate()
  const catalog = useCatalog()
  const { data, error, loading, reload } = useAsync(() => getQuestionByPublicId(publicId), [publicId])

  if ((loading && !data) || catalog.loading) return <LoadingView />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!data) return <EmptyState title="Questão não encontrada" action={<Link to="/questoes" className="btn btn-secondary">Voltar</Link>} />

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={`Editar ${data.public_id}`} description={data.title} />
      <QuestionForm initial={data} onSaved={(id) => navigate(`/questoes/${id}`)} onCancel={() => navigate(`/questoes/${data.public_id}`)} />
    </div>
  )
}
