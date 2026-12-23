import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { LoadingView } from '@/components/ui/feedback'
import { useAuth } from '@/contexts/AuthContext'

/** Protege rotas administrativas. A segurança real está nas políticas RLS; isto só evita telas inúteis. */
export function RequireAdmin() {
  const { isAdmin, loading } = useAuth()
  const location = useLocation()
  if (loading) return <LoadingView />
  if (!isAdmin) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return <Outlet />
}
