import { lazy, Suspense } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { RequireAdmin } from '@/components/RequireAdmin'
import { LoadingView } from '@/components/ui/feedback'
import { AuthProvider } from '@/contexts/AuthContext'
import { CatalogProvider } from '@/contexts/CatalogContext'
import { ToastProvider } from '@/contexts/ToastContext'
import { isSupabaseConfigured } from '@/database/client'
import { AppLayout } from '@/layouts/AppLayout'
import CategoriesPage from '@/pages/CategoriesPage'
import LoginPage from '@/pages/LoginPage'
import NotFoundPage from '@/pages/NotFoundPage'
import QuestionDetailPage from '@/pages/QuestionDetailPage'
import QuestionsPage from '@/pages/QuestionsPage'

// Páginas administrativas (editor rico etc.) são carregadas sob demanda.
const UploadPage = lazy(() => import('@/pages/UploadPage'))
const SettingsPage = lazy(() => import('@/pages/SettingsPage'))
const QuestionEditPage = lazy(() => import('@/pages/QuestionEditPage'))

function MissingConfig() {
  return (
    <div className="mx-auto mt-24 max-w-lg px-6">
      <div className="card p-6">
        <h1 className="text-xl font-semibold">Supabase não configurado</h1>
        <p className="mt-2 text-sm text-mute">
          Defina <code className="font-mono">VITE_SUPABASE_URL</code> e <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> (arquivo <code className="font-mono">.env</code> localmente ou
          Secrets do GitHub no deploy). Veja o README.
        </p>
      </div>
    </div>
  )
}

export default function App() {
  if (!isSupabaseConfigured) return <MissingConfig />

  return (
    // HashRouter: as rotas ficam após "#", então atualizar a página nunca gera 404 no GitHub Pages.
    <HashRouter>
      <ToastProvider>
        <AuthProvider>
          <CatalogProvider>
            <Suspense fallback={<LoadingView />}>
              <Routes>
                <Route element={<AppLayout />}>
                  <Route index element={<Navigate to="/questoes" replace />} />
                  <Route path="/questoes" element={<QuestionsPage />} />
                  <Route path="/questoes/:publicId" element={<QuestionDetailPage />} />
                  <Route path="/categorias" element={<CategoriesPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route element={<RequireAdmin />}>
                    <Route path="/questoes/:publicId/editar" element={<QuestionEditPage />} />
                    <Route path="/upload" element={<UploadPage />} />
                    <Route path="/configuracoes" element={<SettingsPage />} />
                  </Route>
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </Suspense>
          </CatalogProvider>
        </AuthProvider>
      </ToastProvider>
    </HashRouter>
  )
}
