import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ImportPanel } from '@/components/import/ImportPanel'
import { QuestionForm } from '@/components/questions/QuestionForm'
import { ErrorState, LoadingView, PageHeader, Tabs } from '@/components/ui/feedback'
import { useCatalog } from '@/contexts/CatalogContext'
import { listOcrProviders } from '@/services/importers/ocr'

type Tab = 'manual' | 'import' | 'ocr'

export default function UploadPage() {
  const [tab, setTab] = useState<Tab>('manual')
  const navigate = useNavigate()
  const catalog = useCatalog()
  const ocrReady = listOcrProviders().length > 0

  if (catalog.loading) return <LoadingView />
  if (catalog.error) return <ErrorState message={catalog.error} onRetry={() => void catalog.reload()} />

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Upload" description="Cadastre questões manualmente ou importe vários registros de uma vez." />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'manual', label: 'Nova questão' },
          { id: 'import', label: 'Importar JSON / CSV' },
          { id: 'ocr', label: 'OCR (imagens e PDFs)', disabled: !ocrReady, hint: 'Estrutura preparada; nenhum provedor de OCR configurado ainda.' },
        ]}
      />
      {catalog.disciplines.length === 0 && tab === 'manual' ? (
        <p className="card p-5 text-sm text-mute">Crie ao menos uma disciplina em <b>Categorias</b> antes de cadastrar questões.</p>
      ) : tab === 'manual' ? (
        <QuestionForm onSaved={(id) => navigate(`/questoes/${id}`)} />
      ) : (
        tab === 'import' && <ImportPanel />
      )}
    </div>
  )
}
