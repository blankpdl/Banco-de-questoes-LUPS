import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, AlertTriangle, CheckCircle2, Download, FileUp } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useCatalog } from '@/contexts/CatalogContext'
import { useToast } from '@/contexts/ToastContext'
import { commitImport, type CommitResult } from '@/services/importers/commit'
import { CSV_TEMPLATE, JSON_TEMPLATE, parserForFile, hasErrors, type ImportDraft, type ResolvedRow } from '@/services/importers'
import { resolveDrafts } from '@/services/importers/resolve'
import { errorMessage } from '@/utils/errors'
import { DIFFICULTY_LABEL } from '@/utils/labels'

function download(name: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

/** Fluxo: escolher arquivo → revisar linhas (marcar/desmarcar) → confirmar o cadastro. */
export function ImportPanel() {
  const catalog = useCatalog()
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState('')
  const [drafts, setDrafts] = useState<ImportDraft[]>([])
  const [fileErrors, setFileErrors] = useState<string[]>([])
  const [createMissing, setCreateMissing] = useState(true)
  const [selection, setSelection] = useState<Record<number, boolean>>({})
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [result, setResult] = useState<CommitResult | null>(null)

  const rows: ResolvedRow[] = useMemo(
    () => resolveDrafts(drafts, catalog, { createMissing }).map((r) => ({ ...r, selected: !hasErrors(r) && (selection[r.draft.index] ?? true) })),
    [drafts, catalog, createMissing, selection],
  )
  const selectedCount = rows.filter((r) => r.selected).length
  const errorCount = rows.filter(hasErrors).length

  const reset = () => {
    setFileName('')
    setDrafts([])
    setFileErrors([])
    setSelection({})
    setResult(null)
    setProgress(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return
    reset()
    const parser = parserForFile(file.name)
    if (!parser) {
      setFileErrors(['Formato não suportado. Envie um arquivo .json ou .csv.'])
      return
    }
    setFileName(file.name)
    const parsed = parser.parse(await file.text())
    setDrafts(parsed.drafts)
    setFileErrors(parsed.errors)
  }

  const confirm = async () => {
    setProgress({ done: 0, total: selectedCount })
    try {
      const res = await commitImport(rows, catalog, (done, total) => setProgress({ done, total }))
      await catalog.reload()
      setResult(res)
      setDrafts([])
      if (res.failed.length === 0) toast.success(`${res.created} questão(ões) importada(s).`)
      else toast.error(`${res.created} importada(s); ${res.failed.length} com erro.`)
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setProgress(null)
    }
  }

  if (result) {
    return (
      <div className="card space-y-4 p-6">
        <div className="flex items-center gap-2 text-easy">
          <CheckCircle2 className="h-5 w-5" />
          <h3 className="font-semibold">{result.created} questão(ões) importada(s)</h3>
        </div>
        {result.failed.length > 0 && (
          <div>
            <p className="mb-2 text-sm text-danger">{result.failed.length} linha(s) não puderam ser gravadas:</p>
            <ul className="space-y-1 text-sm text-mute">
              {result.failed.map((f) => (
                <li key={f.index}>
                  Linha {f.index} {f.title && `(${f.title})`}: {f.message}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex gap-2">
          <Link to="/questoes" className="btn btn-primary">
            Ver questões
          </Link>
          <Button onClick={reset}>Importar outro arquivo</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="card space-y-4 p-5">
        <div>
          <h3 className="font-semibold">Importação em lote</h3>
          <p className="mt-1 text-sm text-mute">
            Envie um arquivo <b>JSON</b> ou <b>CSV</b> com várias questões. Você poderá revisar tudo antes de gravar.
            Campos: título, enunciado, resolução, dificuldade, origem, instituição, disciplina, assunto, subassunto e tags (separadas por “;”).
            Campos obrigatórios: título, enunciado, origem e disciplina.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => fileRef.current?.click()}>
            <FileUp className="h-4 w-4" /> Escolher arquivo
          </Button>
          <input ref={fileRef} type="file" hidden accept=".json,.csv,application/json,text/csv" onChange={(e) => void onFile(e.target.files?.[0])} />
          <Button variant="ghost" onClick={() => download('modelo-questoes.json', JSON_TEMPLATE, 'application/json')}>
            <Download className="h-4 w-4" /> Modelo JSON
          </Button>
          <Button variant="ghost" onClick={() => download('modelo-questoes.csv', CSV_TEMPLATE, 'text/csv')}>
            <Download className="h-4 w-4" /> Modelo CSV
          </Button>
        </div>
        {fileName && <p className="text-sm text-mute">Arquivo: {fileName}</p>}
        {fileErrors.map((e) => (
          <p key={e} className="flex items-center gap-2 text-sm text-danger">
            <AlertCircle className="h-4 w-4" /> {e}
          </p>
        ))}
      </div>

      {rows.length > 0 && (
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div className="text-sm">
              <b>{rows.length}</b> linha(s) · <b>{selectedCount}</b> selecionada(s)
              {errorCount > 0 && <span className="text-danger"> · {errorCount} com erro</span>}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={createMissing} onChange={(e) => setCreateMissing(e.target.checked)} />
              Criar categorias inexistentes automaticamente
            </label>
          </div>
          <div className="max-h-[32rem] overflow-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="sticky top-0 bg-surface text-xs uppercase tracking-wide text-mute">
                <tr className="border-b border-line">
                  <th className="w-10 px-3 py-2" />
                  <th className="px-3 py-2 text-left">#</th>
                  <th className="px-3 py-2 text-left">Título</th>
                  <th className="px-3 py-2 text-left">Classificação</th>
                  <th className="px-3 py-2 text-left">Dific.</th>
                  <th className="px-3 py-2 text-left">Origem</th>
                  <th className="px-3 py-2 text-left">Tags</th>
                  <th className="px-3 py-2 text-left">Avisos</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.draft.index} className="border-b border-line/60 align-top">
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        aria-label={`Importar linha ${r.draft.index}`}
                        checked={r.selected}
                        disabled={hasErrors(r)}
                        onChange={(e) => setSelection((s) => ({ ...s, [r.draft.index]: e.target.checked }))}
                      />
                    </td>
                    <td className="px-3 py-2 text-mute">{r.draft.index}</td>
                    <td className="max-w-[16rem] px-3 py-2">
                      <div className="truncate font-medium">{r.draft.title || '—'}</div>
                      <div className="truncate text-xs text-mute">{r.draft.statement.slice(0, 80)}</div>
                    </td>
                    <td className="px-3 py-2 text-mute">{[r.draft.discipline, r.draft.subject, r.draft.subsubject].filter(Boolean).join(' › ') || '—'}</td>
                    <td className="px-3 py-2">{DIFFICULTY_LABEL[r.difficulty]}</td>
                    <td className="px-3 py-2 text-mute">{r.draft.source || '—'}</td>
                    <td className="px-3 py-2 text-mute">{r.draft.tags.join(', ') || '—'}</td>
                    <td className="px-3 py-2">
                      {r.issues.map((i) => (
                        <p key={i.message} className={i.level === 'error' ? 'flex gap-1 text-danger' : 'flex gap-1 text-medium'}>
                          {i.level === 'error' ? <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                          <span className="text-xs">{i.message}</span>
                        </p>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-end gap-3 border-t border-line px-4 py-3">
            {progress && (
              <span className="text-sm text-mute">
                Gravando {progress.done}/{progress.total}…
              </span>
            )}
            <Button variant="ghost" onClick={reset} disabled={progress !== null}>
              Cancelar
            </Button>
            <Button variant="primary" disabled={selectedCount === 0} loading={progress !== null} onClick={() => void confirm()}>
              Confirmar importação ({selectedCount})
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
